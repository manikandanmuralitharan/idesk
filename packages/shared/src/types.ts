import type {
  AuditAction,
  Permission,
  RequestPriority,
  RequestStatus,
  RoleName,
} from './enums.js';

export interface ApiErrorResponse {
  statusCode: number;
  error: string;
  message: string | string[];
  timestamp: string;
  path: string;
  correlationId?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: RoleName;
  permissions: Permission[];
  isActive: boolean;
  csrfToken: string;
}

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: RoleName;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceRequestItem {
  id: string;
  reference: string;
  title: string;
  description: string;
  priority: RequestPriority;
  status: RequestStatus;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  assignedTo: {
    id: string;
    name: string;
    email: string;
  } | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
}

export interface CommentAttachmentItem {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  createdAt: string;
}

export interface RequestCommentItem {
  id: string;
  requestId: string;
  content: string;
  author: {
    id: string;
    name: string;
    email: string;
    role: RoleName;
  };
  attachments: CommentAttachmentItem[];
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogItem {
  id: string;
  actorId: string | null;
  actorName: string | null;
  requestId: string | null;
  action: AuditAction;
  eventPayload: Record<string, unknown>;
  payloadHash: string;
  previousHash: string | null;
  signature: string;
  signatureKeyId: string;
  signatureAlgorithm: string;
  signatureVerified?: boolean;
  createdAt: string;
}

export interface DashboardTrendPoint {
  date: string;
  created: number;
  resolved: number;
}

export interface DashboardSummary {
  role: RoleName;
  counts: {
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    assignedToMe?: number;
    unassigned?: number;
  };
  byPriority?: Record<RequestPriority, number>;
  usersByRole?: Record<RoleName, number>;
  trend?: DashboardTrendPoint[];
  recentRequests: ServiceRequestItem[];
}
