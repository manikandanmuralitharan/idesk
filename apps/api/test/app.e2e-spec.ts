import { BadRequestException, ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { GlobalHttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/database/prisma.service';

describe('Service Request Tracker E2E (api/v1)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        exceptionFactory: (errors) => {
          const messages = errors.flatMap((err) =>
            err.constraints ? Object.values(err.constraints) : ['Invalid input'],
          );
          return new BadRequestException({
            error: 'VALIDATION_ERROR',
            message: messages.length === 1 ? messages[0] : messages,
          });
        },
      }),
    );
    app.useGlobalFilters(new GlobalHttpExceptionFilter());

    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  async function loginAs(email: string, password: string) {
    const agent = request.agent(app.getHttpServer());
    const res = await agent
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);
    return { agent, csrfToken: res.body.user.csrfToken as string, user: res.body.user };
  }

  it('rejects invalid login credentials', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'employee@example.com', password: 'WrongPassword123' })
      .expect(401);
  });

  it('supports employee request creation, validation errors, and RBAC enforcement', async () => {
    const emp = await loginAs('employee@example.com', 'Employee@12345');

    // Missing title / description validation
    const invalidRes = await emp.agent
      .post('/api/v1/requests')
      .set('X-CSRF-Token', emp.csrfToken)
      .send({ title: '', description: 'short', priority: 'INVALID' })
      .expect(400);
    expect(invalidRes.body.error).toBe('VALIDATION_ERROR');

    // Valid request creation starts as OPEN
    const createdRes = await emp.agent
      .post('/api/v1/requests')
      .set('X-CSRF-Token', emp.csrfToken)
      .send({
        title: 'E2E Laptop Battery Replacement',
        description: 'Battery drains from 100% to 0% in 20 minutes.',
        priority: 'HIGH',
      })
      .expect(201);

    expect(createdRes.body.status).toBe('OPEN');
    const requestId = createdRes.body.id as string;

    // Employee cannot update status
    await emp.agent
      .patch(`/api/v1/requests/${requestId}/status`)
      .set('X-CSRF-Token', emp.csrfToken)
      .send({ status: 'IN_PROGRESS' })
      .expect(403);

    // Support agent cannot read or update an unassigned request
    const support = await loginAs('support@example.com', 'Support@12345');
    await support.agent.get(`/api/v1/requests/${requestId}`).expect(403);

    // Admin can assign to SUPPORT_AGENT, but not to EMPLOYEE
    const admin = await loginAs('admin@example.com', 'Admin@12345');

    await admin.agent
      .patch(`/api/v1/requests/${requestId}/assign`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ assignedToId: emp.user.id })
      .expect(400);

    const assigned = await admin.agent
      .patch(`/api/v1/requests/${requestId}/assign`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ assignedToId: support.user.id })
      .expect(200);

    expect(assigned.body.assignedTo.id).toBe(support.user.id);

    // Once assigned, Support agent can view and update status OPEN -> IN_PROGRESS -> RESOLVED, but not backwards
    await support.agent.get(`/api/v1/requests/${requestId}`).expect(200);

    await support.agent
      .patch(`/api/v1/requests/${requestId}/status`)
      .set('X-CSRF-Token', support.csrfToken)
      .send({ status: 'RESOLVED' })
      .expect(400);

    await support.agent
      .patch(`/api/v1/requests/${requestId}/status`)
      .set('X-CSRF-Token', support.csrfToken)
      .send({ status: 'IN_PROGRESS' })
      .expect(200);

    // Resolving without resolutionNote is rejected
    await support.agent
      .patch(`/api/v1/requests/${requestId}/status`)
      .set('X-CSRF-Token', support.csrfToken)
      .send({ status: 'RESOLVED' })
      .expect(400);

    const resolved = await support.agent
      .patch(`/api/v1/requests/${requestId}/status`)
      .set('X-CSRF-Token', support.csrfToken)
      .send({
        status: 'RESOLVED',
        resolutionNote: 'Replaced degraded battery and verified charging.',
      })
      .expect(200);

    expect(resolved.body.status).toBe('RESOLVED');
    expect(resolved.body.resolvedAt).toBeTruthy();
    expect(resolved.body.resolutionNote).toBe(
      'Replaced degraded battery and verified charging.',
    );

    // Logout revokes session
    await emp.agent
      .post('/api/v1/auth/logout')
      .set('X-CSRF-Token', emp.csrfToken)
      .expect(200);

    await emp.agent.get('/api/v1/auth/me').expect(401);
  });

  it('prevents employee from reading another user private request', async () => {
    const admin = await loginAs('admin@example.com', 'Admin@12345');
    const adminReq = await admin.agent
      .post('/api/v1/requests')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({
        title: 'Confidential Admin Security Review',
        description: 'Internal security audit review item for administrators.',
        priority: 'CRITICAL',
      })
      .expect(201);

    const emp = await loginAs('employee@example.com', 'Employee@12345');
    await emp.agent.get(`/api/v1/requests/${adminReq.body.id}`).expect(403);
  });

  it('enforces session expiration', async () => {
    const emp = await loginAs('employee@example.com', 'Employee@12345');
    await prisma.userSession.updateMany({
      where: { userId: emp.user.id },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });
    await emp.agent.get('/api/v1/auth/me').expect(401);
  });
});
