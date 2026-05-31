/**
 * Seed script — run with `bun run db:seed`.
 *
 * Uses its own better-sqlite3 connection (NOT lib/db/index.ts) because that
 * module imports `server-only`, which throws outside the Next.js server.
 */
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { promisify } from "node:util";

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";

import * as schema from "./schema";
import type {
  ActivityType,
  TaskPriority,
  TaskStatus,
} from "./schema";

const scrypt = promisify(scryptCb);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return { hash: derived.toString("hex"), salt };
}

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();

function daysAgo(n: number) {
  return new Date(now - n * DAY);
}
function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

const PROJECT_SEED = [
  {
    name: "Website Redesign",
    color: "#6366f1",
    description: "Refresh the marketing site with a new design system.",
    titles: [
      "Audit current pages",
      "Design new hero section",
      "Build component library",
      "Migrate blog templates",
      "Set up analytics",
      "Optimize Lighthouse score",
      "Write new copy",
      "QA across browsers",
    ],
  },
  {
    name: "Mobile App v2",
    color: "#10b981",
    description: "Ship the next major version of the mobile app.",
    titles: [
      "Define v2 scope",
      "Refactor navigation",
      "Implement dark mode",
      "Add offline support",
      "Integrate push notifications",
      "Beta test with users",
      "Fix crash on launch",
      "Prepare App Store assets",
    ],
  },
  {
    name: "Q3 Marketing",
    color: "#f59e0b",
    description: "Campaigns and content for the third quarter.",
    titles: [
      "Plan content calendar",
      "Launch email sequence",
      "Record product demo",
      "Run paid ad experiment",
      "Publish case study",
      "Host webinar",
    ],
  },
  {
    name: "Customer Onboarding",
    color: "#ec4899",
    description: "Improve the first-run experience for new customers.",
    titles: [
      "Map onboarding funnel",
      "Add product tour",
      "Write help docs",
      "Create welcome emails",
      "Reduce time-to-value",
      "Survey churned users",
    ],
  },
];

const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

async function main() {
  const sqlite = new Database(process.env.DATABASE_URL || "local.db");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });

  console.log("Clearing existing data…");
  // Order matters for FKs (children first), though cascade would handle it.
  db.delete(schema.activity).run();
  db.delete(schema.comments).run();
  db.delete(schema.tasks).run();
  db.delete(schema.projects).run();
  db.delete(schema.sessions).run();
  db.delete(schema.users).run();

  console.log("Creating users…");
  const demo = await hashPassword("password123");
  const [demoUser] = await db
    .insert(schema.users)
    .values({
      email: "demo@demo.com",
      name: "Demo User",
      passwordHash: demo.hash,
      passwordSalt: demo.salt,
      role: "admin",
      createdAt: daysAgo(45),
    })
    .returning();

  const member = await hashPassword("password123");
  const [memberUser] = await db
    .insert(schema.users)
    .values({
      email: "sam@demo.com",
      name: "Sam Rivera",
      passwordHash: member.hash,
      passwordSalt: member.salt,
      role: "member",
      createdAt: daysAgo(40),
    })
    .returning();

  const assignees = [demoUser.id, memberUser.id, null];
  const activityRows: {
    userId: string;
    type: ActivityType;
    projectId?: string | null;
    taskId?: string | null;
    metadata?: string | null;
    createdAt: Date;
  }[] = [];

  console.log("Creating projects and tasks…");
  for (const p of PROJECT_SEED) {
    const createdAt = daysAgo(randInt(20, 35));
    const [project] = await db
      .insert(schema.projects)
      .values({
        name: p.name,
        description: p.description,
        color: p.color,
        ownerId: demoUser.id,
        status: "active",
        createdAt,
        updatedAt: createdAt,
      })
      .returning();

    activityRows.push({
      userId: demoUser.id,
      type: "project_created",
      projectId: project.id,
      metadata: JSON.stringify({ name: p.name }),
      createdAt,
    });

    p.titles.forEach((title, i) => {
      const status = pick(STATUSES);
      const priority = pick(PRIORITIES);
      const taskCreated = daysAgo(randInt(5, 25));
      const completedAt =
        status === "done" ? daysAgo(randInt(0, 13)) : null;
      // ~30% of non-done tasks get a due date, some in the past (overdue).
      const dueDate =
        status !== "done" && Math.random() < 0.4
          ? daysAgo(randInt(-10, 6))
          : null;

      const [task] = db
        .insert(schema.tasks)
        .values({
          projectId: project.id,
          title,
          description:
            Math.random() < 0.6
              ? `Details and acceptance criteria for "${title}".`
              : null,
          status,
          priority,
          assigneeId: pick(assignees),
          dueDate,
          completedAt,
          position: i,
          createdAt: taskCreated,
          updatedAt: completedAt ?? taskCreated,
        })
        .returning()
        .all();

      activityRows.push({
        userId: pick([demoUser.id, memberUser.id]),
        type: "task_created",
        projectId: project.id,
        taskId: task.id,
        metadata: JSON.stringify({ title }),
        createdAt: taskCreated,
      });

      if (completedAt) {
        activityRows.push({
          userId: pick([demoUser.id, memberUser.id]),
          type: "task_completed",
          projectId: project.id,
          taskId: task.id,
          metadata: JSON.stringify({ from: "in_progress", to: "done" }),
          createdAt: completedAt,
        });
      }

      // A few comments scattered across tasks.
      if (Math.random() < 0.35) {
        db.insert(schema.comments)
          .values({
            taskId: task.id,
            authorId: pick([demoUser.id, memberUser.id]),
            body: pick([
              "Looks good to me 👍",
              "Can we prioritize this for next sprint?",
              "Blocked on design review.",
              "I'll pick this up tomorrow.",
              "Pushed an initial version, needs feedback.",
            ]),
            createdAt: daysAgo(randInt(0, 10)),
          })
          .run();

        activityRows.push({
          userId: pick([demoUser.id, memberUser.id]),
          type: "comment_added",
          projectId: project.id,
          taskId: task.id,
          createdAt: daysAgo(randInt(0, 10)),
        });
      }
    });
  }

  console.log(`Writing ${activityRows.length} activity rows…`);
  for (const row of activityRows) {
    db.insert(schema.activity)
      .values({
        userId: row.userId,
        type: row.type,
        projectId: row.projectId ?? null,
        taskId: row.taskId ?? null,
        metadata: row.metadata ?? null,
        createdAt: row.createdAt,
      })
      .run();
  }

  const taskCount = db
    .select()
    .from(schema.tasks)
    .all().length;

  console.log("\n✅ Seed complete");
  console.log(`   Users:     2 (demo@demo.com / password123)`);
  console.log(`   Projects:  ${PROJECT_SEED.length}`);
  console.log(`   Tasks:     ${taskCount}`);
  sqlite.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
