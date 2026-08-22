import bcrypt from 'bcrypt';
import { db, pool } from '../index.js';
import {
  users,
  organizations,
  orgMembers,
  projects,
  tasks,
  taskAssignments,
  comments,
} from '../schema.js';
import { env } from '../../config/env.js';

export async function seedDatabase() {
  console.log('🌱 Starting database seeding...');

  // 1. Clean existing data in dependency order
  await db.delete(comments);
  await db.delete(taskAssignments);
  await db.delete(tasks);
  await db.delete(projects);
  await db.delete(orgMembers);
  await db.delete(organizations);
  await db.delete(users);

  console.log('🧹 Existing data wiped.');

  // 2. Hash passwords with bcrypt cost factor >= 12
  const passwordHash = await bcrypt.hash('Password123!', env.BCRYPT_SALT_ROUNDS);

  // 3. Create 5 Users
  const insertedUsers = await db
    .insert(users)
    .values([
      {
        email: 'admin@acme.com',
        fullName: 'Alice Walker',
        passwordHash,
      },
      {
        email: 'bob@acme.com',
        fullName: 'Bob Smith',
        passwordHash,
      },
      {
        email: 'admin@cyberdyne.com',
        fullName: 'Charlie Davis',
        passwordHash,
      },
      {
        email: 'dave@cyberdyne.com',
        fullName: 'Dave Miller',
        passwordHash,
      },
      {
        email: 'eve@freelance.com',
        fullName: 'Eve Johnson',
        passwordHash,
      },
    ])
    .returning();

  const alice = insertedUsers[0];
  const bob = insertedUsers[1];
  const charlie = insertedUsers[2];
  const dave = insertedUsers[3];
  const eve = insertedUsers[4];

  if (!alice || !bob || !charlie || !dave || !eve) {
    throw new Error('Failed to seed users');
  }

  console.log('👤 5 Users created.');

  // 4. Create 2 Organizations
  const insertedOrgs = await db
    .insert(organizations)
    .values([
      {
        name: 'Acme Corporation',
        slug: 'acme-corp',
      },
      {
        name: 'CyberDyne Systems',
        slug: 'cyberdyne-systems',
      },
    ])
    .returning();

  const acme = insertedOrgs[0];
  const cyberdyne = insertedOrgs[1];

  if (!acme || !cyberdyne) {
    throw new Error('Failed to seed organizations');
  }

  console.log('🏢 2 Organizations created.');

  // 5. Assign Organization Memberships & Roles
  await db.insert(orgMembers).values([
    // Acme Corp Members
    { orgId: acme.id, userId: alice.id, role: 'org_admin' },
    { orgId: acme.id, userId: bob.id, role: 'member' },
    { orgId: acme.id, userId: eve.id, role: 'member' },

    // CyberDyne Systems Members
    { orgId: cyberdyne.id, userId: charlie.id, role: 'org_admin' },
    { orgId: cyberdyne.id, userId: dave.id, role: 'member' },
    { orgId: cyberdyne.id, userId: eve.id, role: 'member' },
  ]);

  console.log('👥 Organization memberships linked.');

  // 6. Create Projects (2 per Organization)
  const insertedProjects = await db
    .insert(projects)
    .values([
      {
        orgId: acme.id,
        name: 'Website Redesign',
        description: 'Next.js 15 migration with headless CMS and brand refresh.',
      },
      {
        orgId: acme.id,
        name: 'Mobile App V2',
        description: 'React Native redesign with offline task synchronization.',
      },
      {
        orgId: cyberdyne.id,
        name: 'Autonomous Core Migration',
        description: 'Refactoring distributed compute engine to Rust microservices.',
      },
      {
        orgId: cyberdyne.id,
        name: 'Security Hardening & Audit',
        description: 'Zero-trust network architecture implementation and penetration testing.',
      },
    ])
    .returning();

  const acmeWeb = insertedProjects[0];
  const acmeMobile = insertedProjects[1];
  const cyberCore = insertedProjects[2];
  const cyberSecurity = insertedProjects[3];

  if (!acmeWeb || !acmeMobile || !cyberCore || !cyberSecurity) {
    throw new Error('Failed to seed projects');
  }

  console.log('📁 4 Projects created across organizations.');

  // 7. Create 16 Tasks across statuses and priorities
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const insertedTasks = await db
    .insert(tasks)
    .values([
      // Acme Web Tasks
      {
        projectId: acmeWeb.id,
        orgId: acme.id,
        title: 'Design high-converting Landing Page hero',
        description: 'Implement dark/light mode toggle with Tailwind and responsive mobile layout.',
        status: 'done',
        priority: 'high',
        dueDate: nextWeek,
      },
      {
        projectId: acmeWeb.id,
        orgId: acme.id,
        title: 'Implement NextAuth SSO Integration',
        description: 'OAuth2 with Google and GitHub enterprise identity providers.',
        status: 'in_progress',
        priority: 'urgent',
        dueDate: nextWeek,
      },
      {
        projectId: acmeWeb.id,
        orgId: acme.id,
        title: 'Optimize Core Web Vitals to 95+',
        description: 'Audit bundle size, optimize LCP images with AVIF and minimize CLS.',
        status: 'review',
        priority: 'medium',
        dueDate: nextMonth,
      },
      {
        projectId: acmeWeb.id,
        orgId: acme.id,
        title: 'Configure automated sitemap and robots.txt',
        description: 'Dynamic sitemap generation with canonical URLs for all landing pages.',
        status: 'todo',
        priority: 'low',
        dueDate: nextMonth,
      },

      // Acme Mobile Tasks
      {
        projectId: acmeMobile.id,
        orgId: acme.id,
        title: 'Implement Offline SQLite Sync Engine',
        description: 'Bidirectional sync queue with conflict resolution on reconnection.',
        status: 'in_progress',
        priority: 'urgent',
        dueDate: nextWeek,
      },
      {
        projectId: acmeMobile.id,
        orgId: acme.id,
        title: 'Push Notification Dispatcher',
        description: 'APNS and FCM notification integration via BullMQ background jobs.',
        status: 'todo',
        priority: 'high',
        dueDate: nextMonth,
      },
      {
        projectId: acmeMobile.id,
        orgId: acme.id,
        title: 'Biometric Authentication Flow',
        description: 'FaceID and TouchID fallback authentication on app launch.',
        status: 'review',
        priority: 'medium',
        dueDate: nextWeek,
      },
      {
        projectId: acmeMobile.id,
        orgId: acme.id,
        title: 'App Store Metadata & Screenshots',
        description: 'Prepare localized promotional assets and release notes.',
        status: 'done',
        priority: 'low',
        dueDate: nextWeek,
      },

      // CyberDyne Core Tasks
      {
        projectId: cyberCore.id,
        orgId: cyberdyne.id,
        title: 'Provision gRPC Cluster Gateways',
        description: 'Setup envoy proxy load balancing across Kubernetes nodes.',
        status: 'done',
        priority: 'urgent',
        dueDate: nextWeek,
      },
      {
        projectId: cyberCore.id,
        orgId: cyberdyne.id,
        title: 'Distributed Transaction Outbox Pattern',
        description: 'Ensure at-least-once message delivery via Kafka and PostgreSQL outbox.',
        status: 'in_progress',
        priority: 'high',
        dueDate: nextWeek,
      },
      {
        projectId: cyberCore.id,
        orgId: cyberdyne.id,
        title: 'Benchmark memory allocation under 100k RPS',
        description: 'Profile heap allocations and optimize hot path buffer pooling.',
        status: 'review',
        priority: 'urgent',
        dueDate: nextMonth,
      },
      {
        projectId: cyberCore.id,
        orgId: cyberdyne.id,
        title: 'Setup Grafana Dashboard & Tracing alerts',
        description: 'Prometheus metrics ingestion with P99 latency anomaly alerts.',
        status: 'todo',
        priority: 'medium',
        dueDate: nextMonth,
      },

      // CyberDyne Security Tasks
      {
        projectId: cyberSecurity.id,
        orgId: cyberdyne.id,
        title: 'Implement Vault Secret Rotation Engine',
        description: 'Automated 30-day database credential rotation with zero-downtime leases.',
        status: 'in_progress',
        priority: 'urgent',
        dueDate: nextWeek,
      },
      {
        projectId: cyberSecurity.id,
        orgId: cyberdyne.id,
        title: 'SAST and DAST CI Pipeline Quality Gate',
        description: 'SonarQube and Trivy container vulnerability scanner blocking PR merges.',
        status: 'done',
        priority: 'high',
        dueDate: nextWeek,
      },
      {
        projectId: cyberSecurity.id,
        orgId: cyberdyne.id,
        title: 'SOC2 Type II Evidence Aggregator',
        description: 'Automate collection of access control logs and change management artifacts.',
        status: 'todo',
        priority: 'medium',
        dueDate: nextMonth,
      },
      {
        projectId: cyberSecurity.id,
        orgId: cyberdyne.id,
        title: 'Conduct External Red-Team Penetration Test',
        description: 'Scope external attack surface and publish remediation report.',
        status: 'review',
        priority: 'high',
        dueDate: nextMonth,
      },
    ])
    .returning();

  console.log(`📋 ${insertedTasks.length} Tasks seeded.`);

  // 8. Assign Users to Tasks
  const t0 = insertedTasks[0];
  const t1 = insertedTasks[1];
  const t2 = insertedTasks[2];
  const t4 = insertedTasks[4];
  const t8 = insertedTasks[8];
  const t9 = insertedTasks[9];
  const t10 = insertedTasks[10];
  const t12 = insertedTasks[12];

  if (t0 && t1 && t2 && t4 && t8 && t9 && t10 && t12) {
    await db.insert(taskAssignments).values([
      { taskId: t0.id, userId: alice.id, orgId: acme.id },
      { taskId: t0.id, userId: bob.id, orgId: acme.id },
      { taskId: t1.id, userId: bob.id, orgId: acme.id },
      { taskId: t2.id, userId: eve.id, orgId: acme.id },
      { taskId: t4.id, userId: bob.id, orgId: acme.id },
      { taskId: t8.id, userId: charlie.id, orgId: cyberdyne.id },
      { taskId: t9.id, userId: dave.id, orgId: cyberdyne.id },
      { taskId: t10.id, userId: eve.id, orgId: cyberdyne.id },
      { taskId: t12.id, userId: dave.id, orgId: cyberdyne.id },
    ]);
  }

  console.log('📌 Task assignments created.');

  // 9. Add Sample Comments
  if (t0 && t1 && t9 && t12) {
    await db.insert(comments).values([
      {
        taskId: t0.id,
        userId: alice.id,
        content: 'Hero section typography is approved by design team. Ready to deploy.',
      },
      {
        taskId: t1.id,
        userId: bob.id,
        content: 'Working on token refresh edge cases during OAuth provider redirect.',
      },
      {
        taskId: t9.id,
        userId: charlie.id,
        content: 'Ensure Kafka partition key uses tenant organization UUID.',
      },
      {
        taskId: t12.id,
        userId: dave.id,
        content: 'Vault token renewal daemon tested in staging environment.',
      },
    ]);
  }

  console.log('💬 Sample task comments populated.');
  console.log('✅ Seeding complete! Database is ready.');
}

if (process.argv[1] === import.meta.url || process.argv[1]?.endsWith('seed.ts')) {
  seedDatabase()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('❌ Seeding failed:', err);
      await pool.end();
      process.exit(1);
    });
}
