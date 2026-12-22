import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RequestPriority, RequestStatus } from '@idesk/shared';
import { ChevronLeft, ChevronRight, Loader2, Search, X } from 'lucide-react';
import { cn, formatDateTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  PriorityBadge,
  StatusBadge,
} from '@/components/common/StatusBadge';
import { useRequestsList } from '../hooks/useRequests';
import { CreateRequestDialog } from './CreateRequestDialog';

export function RequestsListPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<RequestStatus | 'ALL'>('ALL');
  const [priority, setPriority] = useState<RequestPriority | 'ALL'>('ALL');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, error } = useRequestsList({
    search,
    status: status === 'ALL' ? '' : status,
    priority: priority === 'ALL' ? '' : priority,
    sortOrder,
    page,
    pageSize: 10,
  });

  const hasActiveFilters =
    Boolean(search.trim()) || status !== 'ALL' || priority !== 'ALL';

  const statusTabs: Array<{ value: RequestStatus | 'ALL'; label: string }> = [
    { value: 'ALL', label: 'All' },
    { value: RequestStatus.OPEN, label: 'Open' },
    { value: RequestStatus.IN_PROGRESS, label: 'In Progress' },
    { value: RequestStatus.RESOLVED, label: 'Resolved' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Service Requests
          </h1>
          <p className="text-sm text-muted-foreground">
            Track, filter, and manage internal IT and facility requests.
          </p>
        </div>
        <CreateRequestDialog />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter by status"
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-secondary/50 p-1"
        >
          {statusTabs.map((tab) => {
            const active = status === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatus(tab.value);
                  setPage(1);
                }}
                className={cn(
                  'rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-card text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              aria-label="Search requests"
              placeholder="Search title or reference..."
              className="h-8 pl-8 text-xs"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <Select
            value={priority}
            onValueChange={(v) => {
              setPriority(v as RequestPriority | 'ALL');
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Filter by priority"
              className="h-8 w-36 text-xs"
            >
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Priorities</SelectItem>
              {Object.values(RequestPriority).map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={sortOrder}
            onValueChange={(v) => setSortOrder(v as 'asc' | 'desc')}
          >
            <SelectTrigger aria-label="Sort order" className="h-8 w-32 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="desc">Newest First</SelectItem>
              <SelectItem value="asc">Oldest First</SelectItem>
            </SelectContent>
          </Select>

          {isFetching && !isLoading && (
            <Loader2
              aria-label="Refreshing requests"
              className="h-4 w-4 animate-spin text-muted-foreground"
            />
          )}

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-xs text-muted-foreground"
              onClick={() => {
                setSearch('');
                setStatus('ALL');
                setPriority('ALL');
                setPage(1);
              }}
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      <Card>
        {isLoading ? (
          <div className="divide-y divide-border p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 py-3">
                <Skeleton className="h-4 w-24" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-6 text-sm text-destructive">
            Failed to load service requests. Please refresh and try again.
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No service requests match your current filters.
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Requester</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell className="font-mono text-xs font-medium">
                      <Link
                        to={`/requests/${req.id}`}
                        className="text-foreground underline-offset-4 hover:underline"
                      >
                        {req.reference}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <Link
                        to={`/requests/${req.id}`}
                        className="block truncate font-medium text-foreground hover:underline"
                      >
                        {req.title}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {req.description}
                      </p>
                    </TableCell>
                    <TableCell>
                      <PriorityBadge priority={req.priority} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={req.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {req.createdBy.name}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {req.assignedTo ? req.assignedTo.name : 'Unassigned'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateTime(req.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
              <span>
                Page {data.page} of {data.totalPages} ({data.total} total)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
