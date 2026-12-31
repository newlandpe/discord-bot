import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from 'drizzle-orm/node-sqlite/migrator';
import { drizzle, type NodeSQLiteDatabase } from 'drizzle-orm/node-sqlite';

export type BotDatabase = NodeSQLiteDatabase;

const connections = new Map<string, BotDatabase>();

export function openDatabase(path = 'data/bot.sqlite'): BotDatabase {
  const filename = path === ':memory:' ? path : resolve(path);
  if (filename !== ':memory:') {
    const existing = connections.get(filename);
    if (existing) return existing;
    mkdirSync(dirname(filename), { recursive: true });
  }

  const client = new DatabaseSync(filename);
  const db = drizzle({ client });
  migrate(db, { migrationsFolder: resolve(process.cwd(), 'drizzle') });

  if (filename !== ':memory:') connections.set(filename, db);
  return db;
}
