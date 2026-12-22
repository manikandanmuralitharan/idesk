import 'dotenv/config';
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
    },
  ];

  for (const req of sampleRequests) {
    await prisma.serviceRequest.upsert({
      where: { reference: req.reference },
      update: {},
      create: req,
    });
  }

  console.log('Seed completed: 3 roles, 3 demo users, 4 sample service requests.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
