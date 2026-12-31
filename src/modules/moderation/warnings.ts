import { and, desc, eq } from 'drizzle-orm';
import type { BotDatabase } from '../../database/client.js';
import { openDatabase } from '../../database/client.js';
import { guildWarnings } from '../../database/schema.js';

export interface Warning {
  id: number;
  moderatorId: string;
  reason: string;
  createdAt: number;
}

export class WarningStore {
  private readonly db: BotDatabase;

  constructor(database: BotDatabase | string = openDatabase()) {
    this.db = typeof database === 'string' ? openDatabase(database) : database;
  }

  add(guildId: string, userId: string, moderatorId: string, reason: string): void {
    this.db
      .insert(guildWarnings)
      .values({ guildId, userId, moderatorId, reason, createdAt: Date.now() })
      .run();
  }

  list(guildId: string, userId: string, limit = 10): Warning[] {
    return this.db
      .select({
        id: guildWarnings.id,
        moderatorId: guildWarnings.moderatorId,
        reason: guildWarnings.reason,
        createdAt: guildWarnings.createdAt,
      })
      .from(guildWarnings)
      .where(and(eq(guildWarnings.guildId, guildId), eq(guildWarnings.userId, userId)))
      .orderBy(desc(guildWarnings.id))
      .limit(limit)
      .all();
  }

  remove(guildId: string, id: number): boolean {
    return this.db
      .delete(guildWarnings)
      .where(and(eq(guildWarnings.guildId, guildId), eq(guildWarnings.id, id)))
      .returning({ id: guildWarnings.id })
      .all().length > 0;
  }
}
