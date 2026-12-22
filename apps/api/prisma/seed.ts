import dotenv from 'dotenv';
import * as path from 'node:path';
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();
import { PrismaClient, RequestPriority, RequestStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { ROLE_PERMISSIONS, RoleName } from '@idesk/shared';

const prisma = new PrismaClient();
const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS ?? 12);

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

async function main(): Promise<void> {
  const roleEntries = [
    { name: RoleName.ADMIN, permissions: [...ROLE_PERMISSIONS.ADMIN] },
    {
      name: RoleName.SUPPORT_AGENT,
      permissions: [...ROLE_PERMISSIONS.SUPPORT_AGENT],
    },
    { name: RoleName.EMPLOYEE, permissions: [...ROLE_PERMISSIONS.EMPLOYEE] },
  ];

  const roles = new Map<string, string>();
  for (const r of roleEntries) {
    const upserted = await prisma.role.upsert({
      where: { name: r.name },
      update: { permissions: r.permissions },
      create: { name: r.name, permissions: r.permissions },
    });
    roles.set(r.name, upserted.id);
  }

  const demoUsers = [
    {
      name: 'System Administrator',
      email: 'admin@example.com',
      password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345',
      role: RoleName.ADMIN,
    },
    {
      name: 'Alex Rivera (Support)',
      email: 'support@example.com',
      password: process.env.SEED_SUPPORT_PASSWORD ?? 'Support@12345',
      role: RoleName.SUPPORT_AGENT,
    },
    {
      name: 'Jordan Taylor (Employee)',
      email: 'employee@example.com',
      password: process.env.SEED_EMPLOYEE_PASSWORD ?? 'Employee@12345',
      role: RoleName.EMPLOYEE,
    },
  ];

  const users = new Map<string, string>();
  for (const u of demoUsers) {
    const passwordHash = await hashPassword(u.password);
    const upserted = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        roleId: roles.get(u.role)!,
        isActive: true,
      },
      create: {
        name: u.name,
        email: u.email,
        passwordHash,
        roleId: roles.get(u.role)!,
        isActive: true,
      },
    });
    users.set(u.email, upserted.id);
  }

  const employeeId = users.get('employee@example.com')!;
  const supportId = users.get('support@example.com')!;
  const adminId = users.get('admin@example.com')!;

  const sampleRequests = [
    {
      reference: 'SR-2026-0001',
      title: 'Laptop malfunction - keyboard keys unresponsive',
      description:
        'Several keys on my company-issued laptop (E, R, T) stopped responding after a system update. Need hardware diagnostics or a loaner.',
      priority: RequestPriority.HIGH,
      status: RequestStatus.OPEN,
      createdById: employeeId,
      assignedToId: null,
      resolvedAt: null,
    },
    {
      reference: 'SR-2026-0002',
      title: 'Software installation request: JetBrains IntelliJ IDEA',
      description:
        'Requesting a licensed installation of IntelliJ IDEA Ultimate for backend microservice development on my workstation.',
      priority: RequestPriority.MEDIUM,
      status: RequestStatus.IN_PROGRESS,
      createdById: employeeId,
      assignedToId: supportId,
      resolvedAt: null,
    },
    {
      reference: 'SR-2026-0003',
      title: 'VPN access permission for staging environment',
      description:
        'Need VPN group membership updated to reach the internal staging cluster for Q4 release verification.',
      priority: RequestPriority.CRITICAL,
      status: RequestStatus.OPEN,
      createdById: employeeId,
      assignedToId: supportId,
      resolvedAt: null,
    },
    {
      reference: 'SR-2026-0004',
      title: 'Monitor replacement request (flickering DisplayPort)',
      description:
        'Secondary 27-inch desk monitor intermittently loses signal on DisplayPort. Cable swap did not resolve the issue.',
      priority: RequestPriority.LOW,
      status: RequestStatus.RESOLVED,
      createdById: employeeId,
      assignedToId: supportId,
      resolvedAt: new Date(Date.now() - 86400_000),
      resolutionNote:
        'Replaced defective 27-inch DisplayPort monitor with spare unit and verified 60Hz output.',
    },
  ];

  const requestMap = new Map<string, string>();
  for (const req of sampleRequests) {
    const upsertedReq = await prisma.serviceRequest.upsert({
      where: { reference: req.reference },
      update: {
        ...(req.resolutionNote ? { resolutionNote: req.resolutionNote } : {}),
      },
      create: req,
    });
    requestMap.set(req.reference, upsertedReq.id);
  }

  const sampleComments: Array<{
    reference: string;
    authorId: string;
    content: string;
    minutesAgo: number;
  }> = [
    {
      reference: 'SR-2026-0002',
      authorId: supportId,
      content: 'Hi Jordan, I am reviewing your IntelliJ Ultimate license allocation now.',
      minutesAgo: 95,
    },
    {
      reference: 'SR-2026-0002',
      authorId: supportId,
      content: 'Can you confirm whether you need the Windows x64 or Apple Silicon installer?',
      minutesAgo: 93,
    },
    {
      reference: 'SR-2026-0002',
      authorId: employeeId,
      content: 'Windows x64 please. Thank you!',
      minutesAgo: 80,
    },
    {
      reference: 'SR-2026-0003',
      authorId: adminId,
      content: 'Assigned to Alex for urgent staging VPN group provisioning.',
      minutesAgo: 45,
    },
    {
      reference: 'SR-2026-0003',
      authorId: supportId,
      content: 'Checking your IAM group membership and firewall policy.',
      minutesAgo: 30,
    },
    {
      reference: 'SR-2026-0004',
      authorId: supportId,
      content: 'Swapped the monitor at Desk 4B and tested DisplayPort stability for 15 minutes.',
      minutesAgo: 1500,
    },
    {
      reference: 'SR-2026-0004',
      authorId: employeeId,
      content: 'Confirmed, no more flickering. Thanks!',
      minutesAgo: 1460,
    },
  ];

  let seededComments = 0;
  for (const ref of new Set(sampleComments.map((c) => c.reference))) {
    const requestId = requestMap.get(ref);
    if (!requestId) continue;
    const existingCount = await prisma.requestComment.count({
      where: { requestId },
    });
    if (existingCount === 0) {
      const items = sampleComments.filter((c) => c.reference === ref);
      for (const item of items) {
        await prisma.requestComment.create({
          data: {
            requestId,
            authorId: item.authorId,
            content: item.content,
            createdAt: new Date(Date.now() - item.minutesAgo * 60_000),
          },
        });
        seededComments += 1;
      }
    }
  }

  console.log(
    `Seed completed: 3 roles, 3 demo users, 4 sample service requests, ${seededComments} chat comments.`,
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
