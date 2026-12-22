import { RequestPriority, RequestStatus } from '@idesk/shared';
import { Badge } from '@/components/ui/badge';

const STATUS_LABELS: Record<RequestStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
};

const STATUS_VARIANTS: Record<
  RequestStatus,
  'info' | 'warning' | 'success'
> = {
  OPEN: 'info',
  IN_PROGRESS: 'warning',
  RESOLVED: 'success',
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <Badge variant={STATUS_VARIANTS[status]}>
      {STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

const PRIORITY_VARIANTS: Record<
  RequestPriority,
  'secondary' | 'outline' | 'warning' | 'destructive'
> = {
  LOW: 'secondary',
  MEDIUM: 'outline',
  HIGH: 'warning',
  CRITICAL: 'destructive',
};

export function PriorityBadge({ priority }: { priority: RequestPriority }) {
  return <Badge variant={PRIORITY_VARIANTS[priority]}>{priority}</Badge>;
}
