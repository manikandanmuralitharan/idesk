import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  AuditAction,
  Permission,
  REQUEST_TRANSITIONS,
  RequestStatus,
  RoleName,
} from '@idesk/shared';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  GitCommitHorizontal,
  MessageSquare,
  PlusCircle,
  Shield,
  User as UserIcon,
  UserCheck,
} from 'lucide-react';
import { cn, formatDateTime } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  PriorityBadge,
  StatusBadge,
} from '@/components/common/StatusBadge';
import { useCurrentUser } from '@/features/authentication/hooks/useAuth';
import { RequestChatThread } from '@/features/comments/components/RequestChatThread';
import { useComments } from '@/features/comments/hooks/useComments';
import { listUsers } from '@/features/users/services/users.service';
import {
  useAssignRequestMutation,
  useRequestAuditLogs,
  useRequestDetail,
  useUpdateStatusMutation,
} from '../hooks/useRequests';

const LIFECYCLE_STEPS: Array<{ key: RequestStatus; label: string }> = [
  { key: RequestStatus.OPEN, label: 'Open' },
  { key: RequestStatus.IN_PROGRESS, label: 'In Progress' },
  { key: RequestStatus.RESOLVED, label: 'Resolved' },
];

function getAuditMeta(action: AuditAction) {
  switch (action) {
    case AuditAction.REQUEST_CREATED:
      return {
        label: 'Request created',
        icon: PlusCircle,
        tone: 'bg-blue-50 text-blue-700 border-blue-200',
      };
    case AuditAction.REQUEST_ASSIGNED:
      return {
        label: 'Assignment updated',
        icon: UserCheck,
        tone: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case AuditAction.REQUEST_STATUS_UPDATED:
      return {
        label: 'Status transitioned',
        icon: GitCommitHorizontal,
        tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case AuditAction.COMMENT_ADDED:
      return {
        label: 'Message posted',
        icon: MessageSquare,
        tone: 'bg-slate-100 text-slate-700 border-slate-200',
      };
    default:
      return {
        label: action,
        icon: Shield,
        tone: 'bg-secondary text-foreground border-border',
      };
  }
}

export function RequestDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { data: user } = useCurrentUser();
  const { data: req, isLoading, error } = useRequestDetail(id);
  const { data: comments = [], isLoading: commentsLoading } = useComments(id);
  const { data: auditData } = useRequestAuditLogs(id);

  const canUpdateStatus = user?.permissions.includes(
    Permission.REQUEST_UPDATE_STATUS,
  );
  const canAssign = user?.permissions.includes(Permission.REQUEST_ASSIGN);

  const { data: supportAgents = [] } = useQuery({
    queryKey: ['users', 'SUPPORT_AGENT'],
    queryFn: () => listUsers(RoleName.SUPPORT_AGENT),
    enabled: Boolean(canAssign),
  });

  const [resolveOpen, setResolveOpen] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');
  const [resolutionError, setResolutionError] = useState<string | null>(null);

  const updateStatusMutation = useUpdateStatusMutation(id);
  const assignMutation = useAssignRequestMutation(id);

  const handleConfirmResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = resolutionNote.trim();
    if (trimmed.length < 5) {
      setResolutionError(
        'Please enter at least 5 characters explaining the resolution.',
      );
      return;
    }
    setResolutionError(null);
    await updateStatusMutation.mutateAsync({
      status: RequestStatus.RESOLVED,
      resolutionNote: trimmed,
    });
    setResolutionNote('');
    setResolveOpen(false);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="space-y-2 border-b border-border pb-5">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-8 w-80" />
          <div className="flex gap-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-80 w-full rounded-lg" />
          </div>
          <Skeleton className="h-72 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  if (error || !req) {
    const message =
      error instanceof ApiError
        ? error.message
        : 'Service request not found or access denied.';
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/requests">
            <ArrowLeft className="h-4 w-4" />
            Back to Requests
          </Link>
        </Button>
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {message}
        </div>
      </div>
    );
  }

  const nextStatuses = REQUEST_TRANSITIONS[req.status];
  const currentStepIdx = LIFECYCLE_STEPS.findIndex((s) => s.key === req.status);
  const auditEvents = auditData?.items ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link
              to="/requests"
              className="inline-flex items-center gap-1 font-medium hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Service Requests
            </Link>
            <span>/</span>
            <span className="font-mono font-medium text-foreground">
              {req.reference}
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {req.title}
          </h1>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <StatusBadge status={req.status} />
            <PriorityBadge priority={req.priority} />
            <span className="text-xs text-muted-foreground">
              Opened {formatDateTime(req.createdAt)} by {req.createdBy.name}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-3">
          <div className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs">
            {LIFECYCLE_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              return (
                <div key={step.key} className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 font-medium',
                      isCurrent
                        ? 'text-foreground'
                        : reached
                          ? 'text-emerald-700'
                          : 'text-muted-foreground/60',
                    )}
                  >
                    <CheckCircle2
                      className={cn(
                        'h-3.5 w-3.5',
                        reached ? 'text-emerald-600' : 'text-muted-foreground/40',
                      )}
                    />
                    {step.label}
                  </span>
                  {idx < LIFECYCLE_STEPS.length - 1 && (
                    <span className="text-muted-foreground/40">→</span>
                  )}
                </div>
              );
            })}
          </div>

          {canUpdateStatus && nextStatuses.length > 0 && (
            <div className="flex items-center gap-2">
              {nextStatuses.map((next) => (
                <Button
                  key={next}
                  size="sm"
                  disabled={updateStatusMutation.isPending}
                  onClick={() => {
                    if (next === RequestStatus.RESOLVED) {
                      setResolutionError(null);
                      setResolveOpen(true);
                    } else {
                      updateStatusMutation.mutate({ status: next });
                    }
                  }}
                >
                  Move to {next.replace('_', ' ')}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        <div className="lg:col-span-2">
          <Tabs defaultValue="chat" className="w-full">
            <TabsList>
              <TabsTrigger value="chat">
                Activity Chat{comments.length > 0 ? ` (${comments.length})` : ''}
              </TabsTrigger>
              <TabsTrigger value="audit">
                Audit Trail{auditData && auditData.total > 0 ? ` (${auditData.total})` : ''}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="chat">
              <RequestChatThread
                requestId={id}
                comments={comments}
                currentUserId={user?.id}
                isLoading={commentsLoading}
              />
            </TabsContent>

            <TabsContent value="audit">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-muted-foreground" />
                    <CardTitle>Audit Trail</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-5">
                  {auditEvents.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No audit events recorded yet.
                    </p>
                  ) : (
                    <ol className="relative ml-3 space-y-6 border-l border-border pl-6">
                      {auditEvents.map((ev) => {
                        const meta = getAuditMeta(ev.action);
                        const Icon = meta.icon;
                        const data = (ev.eventPayload?.data ?? {}) as Record<
                          string,
                          unknown
                        >;
                        return (
                          <li key={ev.id} className="relative">
                            <span
                              className={cn(
                                'absolute -left-[35px] flex h-6 w-6 items-center justify-center rounded-full border shadow-2xs',
                                meta.tone,
                              )}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-medium text-foreground">
                                  {meta.label}
                                </span>
                                {ev.action ===
                                  AuditAction.REQUEST_STATUS_UPDATED &&
                                  typeof data.fromStatus === 'string' &&
                                  typeof data.toStatus === 'string' && (
                                    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/60 px-2 py-0.5 text-[11px] font-medium text-foreground">
                                      {data.fromStatus.replace('_', ' ')} →{' '}
                                      {data.toStatus.replace('_', ' ')}
                                    </span>
                                  )}
                                <Badge
                                  variant={
                                    ev.signatureVerified ? 'success' : 'warning'
                                  }
                                >
                                  {ev.signatureVerified
                                    ? `${ev.signatureAlgorithm} Verified`
                                    : 'Unverified'}
                                </Badge>
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {formatDateTime(ev.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              by{' '}
                              <span className="font-medium text-foreground/80">
                                {ev.actorName ?? 'System'}
                              </span>
                            </p>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground/80">
                              Hash: {ev.payloadHash}
                            </p>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <div className="space-y-6 lg:sticky lg:top-20">
          <Card>
            <CardHeader className="border-b border-border pb-3">
              <CardTitle>Request Details</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border pt-2 text-sm">
              <div className="py-3">
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                  Request Description
                </p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {req.description}
                </p>
              </div>
              <div className="flex items-start justify-between gap-3 py-3">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <UserIcon className="h-3.5 w-3.5" />
                  Requester
                </span>
                <div className="text-right">
                  <p className="font-medium text-foreground">
                    {req.createdBy.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {req.createdBy.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" />
                  Created
                </span>
                <span className="text-xs font-medium">
                  {formatDateTime(req.createdAt)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 py-3">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  Last Updated
                </span>
                <span className="text-xs font-medium">
                  {formatDateTime(req.updatedAt)}
                </span>
              </div>

              {req.resolvedAt && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Resolved
                  </span>
                  <span className="text-xs font-medium">
                    {formatDateTime(req.resolvedAt)}
                  </span>
                </div>
              )}

              <div className="py-3">
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                  Assigned Support Agent
                </p>
                {canAssign ? (
                  <Select
                    value={req.assignedTo?.id ?? 'UNASSIGNED'}
                    onValueChange={(val) =>
                      assignMutation.mutate({
                        assignedToId: val === 'UNASSIGNED' ? null : val,
                      })
                    }
                    disabled={assignMutation.isPending}
                  >
                    <SelectTrigger aria-label="Assign support agent">
                      <SelectValue placeholder="Unassigned" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
                      {supportAgents
                        .filter((u) => u.isActive)
                        .map((agent) => (
                          <SelectItem key={agent.id} value={agent.id}>
                            {agent.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="font-medium text-foreground">
                    {req.assignedTo ? req.assignedTo.name : 'Unassigned'}
                  </p>
                )}
              </div>


              {req.resolutionNote && (
                <div className="pt-3">
                  <p className="mb-1.5 text-xs font-medium text-emerald-700">
                    Resolution Summary
                  </p>
                  <div className="rounded-md border border-emerald-200 bg-emerald-50/70 p-2.5 text-sm leading-relaxed text-emerald-950">
                    {req.resolutionNote}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={resolveOpen} onOpenChange={setResolveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resolve Service Request</DialogTitle>
            <DialogDescription>
              Provide a brief summary of how {req.reference} was resolved.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmResolve} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="resolution-note">Resolution Note</Label>
              <Textarea
                id="resolution-note"
                placeholder="e.g., Replaced faulty laptop battery and verified charging..."
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
              />
              {resolutionError && (
                <p className="text-xs text-destructive">{resolutionError}</p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setResolveOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updateStatusMutation.isPending}>
                {updateStatusMutation.isPending
                  ? 'Resolving...'
                  : 'Confirm Resolution'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
