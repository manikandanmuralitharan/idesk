export const RoleName = {
  EMPLOYEE: 'EMPLOYEE',
  SUPPORT_AGENT: 'SUPPORT_AGENT',
  ADMIN: 'ADMIN',
} as const;
export type RoleName = (typeof RoleName)[keyof typeof RoleName];

export const RequestPriority = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
} as const;
export type RequestPriority =
  (typeof RequestPriority)[keyof typeof RequestPriority];

export const RequestStatus = {
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
} as const;
export type RequestStatus = (typeof RequestStatus)[keyof typeof RequestStatus];

export const Permission = {
  REQUEST_CREATE: 'request:create',
  REQUEST_READ_OWN: 'request:read:own',
  REQUEST_READ_ALL: 'request:read:all',
  REQUEST_UPDATE_STATUS: 'request:update:status',
  REQUEST_ASSIGN: 'request:assign',
  COMMENT_CREATE_OWN: 'comment:create:own',
  COMMENT_CREATE_ALL: 'comment:create:all',
  USER_MANAGE: 'user:manage',
  ROLE_MANAGE: 'role:manage',
  AUDIT_READ: 'audit:read',
  DASHBOARD_ADMIN: 'dashboard:admin',
} as const;
export type Permission = (typeof Permission)[keyof typeof Permission];

export const AuditAction = {
  REQUEST_CREATED: 'REQUEST_CREATED',
  REQUEST_STATUS_UPDATED: 'REQUEST_STATUS_UPDATED',
  REQUEST_ASSIGNED: 'REQUEST_ASSIGNED',
  COMMENT_ADDED: 'COMMENT_ADDED',
  USER_CREATED: 'USER_CREATED',
  USER_UPDATED: 'USER_UPDATED',
  AUTH_LOGIN_SUCCESS: 'AUTH_LOGIN_SUCCESS',
  AUTH_LOGIN_FAILED: 'AUTH_LOGIN_FAILED',
  AUTH_LOGOUT: 'AUTH_LOGOUT',
  CRYPTO_KEY_GENERATED: 'CRYPTO_KEY_GENERATED',
  CRYPTO_KEY_ROTATED: 'CRYPTO_KEY_ROTATED',
  CRYPTO_KEY_REVOKED: 'CRYPTO_KEY_REVOKED',
} as const;
export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];
