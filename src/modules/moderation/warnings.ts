import { DatabaseSync } from 'node:sqlite';

export interface Warning {
  id: number;
  moderatorId: string;
  reason: string;
  createdAt: number;
}

export class WarningStore {
  private readonly db: DatabaseSync;

  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec(`CREATE TABLE IF NOT EXISTS warnings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      moderator_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`);
  }

  add(userId: string, moderatorId: string, reason: string): void {
    this.db
      .prepare('INSERT INTO warnings (user_id, moderator_id, reason, created_at) VALUES (?, ?, ?, ?)')
      .run(userId, moderatorId, reason, Date.now());
  }

  list(userId: string, limit = 10): Warning[] {
    return this.db
      .prepare(`SELECT id, moderator_id AS moderatorId, reason, created_at AS createdAt
        FROM warnings WHERE user_id = ? ORDER BY id DESC LIMIT ?`)
      .all(userId, limit) as unknown as Warning[];
  }

  remove(id: number): boolean {
    return this.db.prepare('DELETE FROM warnings WHERE id = ?').run(id).changes > 0;
  }
}
