import { z } from 'zod';
import { RequestPriority, RequestStatus, RoleName } from './enums.js';

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(1, 'Password is required'),
});

export const createRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(160, 'Title must be at most 160 characters'),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(5000, 'Description must be at most 5000 characters'),
  priority: z.enum([
    RequestPriority.LOW,
    RequestPriority.MEDIUM,
    RequestPriority.HIGH,
    RequestPriority.CRITICAL,
  ]),
  createdById: z.string().uuid().optional(),
});

export const updateRequestStatusSchema = z
  .object({
    status: z.enum([
      RequestStatus.OPEN,
      RequestStatus.IN_PROGRESS,
      RequestStatus.RESOLVED,
    ]),
    resolutionNote: z
      .string()
      .trim()
      .max(2000, 'Resolution note must be at most 2000 characters')
      .optional(),
  })
  .refine(
    (data) =>
      data.status !== RequestStatus.RESOLVED ||
      (data.resolutionNote !== undefined && data.resolutionNote.length >= 5),
    {
      message: 'Resolution note must be at least 5 characters',
      path: ['resolutionNote'],
    },
  );

export const assignRequestSchema = z.object({
  assignedToId: z.string().uuid('Valid support agent ID is required').nullable(),
});

export const createCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .max(2000, 'Comment must be at most 2000 characters')
    .default(''),
});

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  email: z.string().trim().email('Valid email address is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
  role: z.enum([RoleName.EMPLOYEE, RoleName.SUPPORT_AGENT, RoleName.ADMIN]),
});

export const updateUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters')
    .optional(),
  role: z
    .enum([RoleName.EMPLOYEE, RoleName.SUPPORT_AGENT, RoleName.ADMIN])
    .optional(),
  isActive: z.boolean().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateRequestStatusInput = z.infer<typeof updateRequestStatusSchema>;
export type AssignRequestInput = z.infer<typeof assignRequestSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
