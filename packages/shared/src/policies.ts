import { Permission, RequestStatus, RoleName } from './enums.js';

export const REQUEST_TRANSITIONS: Record<
  RequestStatus,
  readonly RequestStatus[]
> = {
  [RequestStatus.OPEN]: [RequestStatus.IN_PROGRESS],
  [RequestStatus.IN_PROGRESS]: [RequestStatus.RESOLVED],
  [RequestStatus.RESOLVED]: [],
} as const;

export function canTransitionStatus(
  from: RequestStatus,
  to: RequestStatus,
): boolean {
  return REQUEST_TRANSITIONS[from].includes(to);
}

export const ROLE_PERMISSIONS: Record<RoleName, readonly Permission[]> = {
  [RoleName.EMPLOYEE]: [
    Permission.REQUEST_CREATE,
    Permission.REQUEST_READ_OWN,
    Permission.COMMENT_CREATE_OWN,
  ],
  [RoleName.SUPPORT_AGENT]: [
    Permission.REQUEST_CREATE,
    Permission.REQUEST_READ_OWN,
    Permission.REQUEST_READ_ALL,
    Permission.REQUEST_UPDATE_STATUS,
    Permission.COMMENT_CREATE_OWN,
    Permission.COMMENT_CREATE_ALL,
  ],
  [RoleName.ADMIN]: [
    Permission.REQUEST_CREATE,
    Permission.REQUEST_READ_OWN,
    Permission.REQUEST_READ_ALL,
    Permission.REQUEST_UPDATE_STATUS,
    Permission.REQUEST_ASSIGN,
    Permission.COMMENT_CREATE_OWN,
    Permission.COMMENT_CREATE_ALL,
    Permission.USER_MANAGE,
    Permission.ROLE_MANAGE,
    Permission.AUDIT_READ,
    Permission.DASHBOARD_ADMIN,
  ],
} as const;
