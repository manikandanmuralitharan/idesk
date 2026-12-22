import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RequestPriority, RequestStatus } from '@idesk/shared';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { formatDateTime } from '@/lib/utils';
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

  const { data, isLoading, error } = useRequestsList({
    search,
    status: status === 'ALL' ? '' : status,
    priority: priority === 'ALL' ? '' : priority,
    sortOrder,
    page,
    pageSize: 10,
  });

  return (
    <div className="space-y-5">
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

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              aria-label="Search requests"
              placeholder="Search title or reference..."
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v as RequestStatus | 'ALL');
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by status">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              {Object.values(RequestStatus).map((s) => (
                <SelectItem key={s} value={s}>
                  {s.replace('_', ' ')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={priority}
            onValueChange={(v) => {
              setPriority(v as RequestPriority | 'ALL');
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filter by priority">
              <SelectValue placeholder="All Priorities" />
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
            <SelectTrigger aria-label="Sort order">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="desc">Newest First</SelectItem>
              <SelectItem value="asc">Oldest First</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card>
        {isLoading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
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
