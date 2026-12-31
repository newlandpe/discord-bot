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
    this.db.exec(`CREATE TABLE IF NOT EXISTS guild_warnings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      moderator_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`);
    this.db.exec('CREATE INDEX IF NOT EXISTS guild_warnings_guild_user_id ON guild_warnings (guild_id, user_id, id)');
  }

  add(guildId: string, userId: string, moderatorId: string, reason: string): void {
    this.db
      .prepare('INSERT INTO guild_warnings (guild_id, user_id, moderator_id, reason, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(guildId, userId, moderatorId, reason, Date.now());
  }

  list(guildId: string, userId: string, limit = 10): Warning[] {
    return this.db
      .prepare(`SELECT id, moderator_id AS moderatorId, reason, created_at AS createdAt
        FROM guild_warnings WHERE guild_id = ? AND user_id = ? ORDER BY id DESC LIMIT ?`)
      .all(guildId, userId, limit) as unknown as Warning[];
  }

  remove(guildId: string, id: number): boolean {
    return this.db.prepare('DELETE FROM guild_warnings WHERE guild_id = ? AND id = ?').run(guildId, id).changes > 0;
  }
}
