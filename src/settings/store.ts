import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type Locale = 'en' | 'uk';

export interface EmbedTemplate {
  title?: string;
  description?: string;
  color?: number;
  url?: string;
  author?: { name?: string; url?: string; iconUrl?: string };
  footer?: { text?: string; iconUrl?: string };
  thumbnailUrl?: string;
  imageUrl?: string;
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
}

export interface MessageTranslation {
  content: string | null;
  embed: EmbedTemplate | null;
  embedConfigured?: boolean;
}

export interface MessageTranslationInput {
  content: string | null;
  embed?: EmbedTemplate | null;
}

export interface MessageOptions {
  enabled: boolean;
  channelId: string | null;
}

export class SettingsStore {
  private readonly db: DatabaseSync;

  constructor(path = 'data/bot.sqlite') {
    mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS guild_settings (
        guild_id TEXT PRIMARY KEY,
        locale TEXT NOT NULL DEFAULT 'uk'
      );
      CREATE TABLE IF NOT EXISTS message_options (
        guild_id TEXT NOT NULL,
        message_key TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        channel_id TEXT,
        PRIMARY KEY (guild_id, message_key)
      );
      CREATE TABLE IF NOT EXISTS message_translations (
        guild_id TEXT NOT NULL,
        message_key TEXT NOT NULL,
        locale TEXT NOT NULL,
        content TEXT,
        embed_json TEXT,
        PRIMARY KEY (guild_id, message_key, locale)
      );
      CREATE TABLE IF NOT EXISTS guild_values (
        guild_id TEXT NOT NULL,
        setting_key TEXT NOT NULL,
        value TEXT,
        PRIMARY KEY (guild_id, setting_key)
      );
    `);
  }

  getLocale(guildId: string): Locale {
    const row = this.db.prepare('SELECT locale FROM guild_settings WHERE guild_id = ?').get(guildId) as
      | { locale: string }
      | undefined;
    return row?.locale === 'en' ? 'en' : 'uk';
  }

  setLocale(guildId: string, locale: Locale): void {
    this.db
      .prepare(`INSERT INTO guild_settings (guild_id, locale) VALUES (?, ?)
        ON CONFLICT(guild_id) DO UPDATE SET locale = excluded.locale`)
      .run(guildId, locale);
  }

  getValue(guildId: string, key: string): string | null | undefined {
    const row = this.db
      .prepare('SELECT value FROM guild_values WHERE guild_id = ? AND setting_key = ?')
      .get(guildId, key) as { value: string | null } | undefined;
    return row?.value;
  }

  getValueOrFallback(guildId: string, key: string, fallback: string | null): string | null {
    const value = this.getValue(guildId, key);
    return value === undefined ? fallback : value;
  }

  setValue(guildId: string, key: string, value: string | null): void {
    this.db
      .prepare(`INSERT INTO guild_values (guild_id, setting_key, value) VALUES (?, ?, ?)
        ON CONFLICT(guild_id, setting_key) DO UPDATE SET value = excluded.value`)
      .run(guildId, key, value);
  }

  getMessageOptions(guildId: string, key: string): MessageOptions {
    const row = this.db
      .prepare('SELECT enabled, channel_id FROM message_options WHERE guild_id = ? AND message_key = ?')
      .get(guildId, key) as { enabled: number; channel_id: string | null } | undefined;
    return { enabled: row?.enabled !== 0, channelId: row?.channel_id ?? null };
  }

  setMessageOptions(guildId: string, key: string, options: MessageOptions): void {
    this.db
      .prepare(`INSERT INTO message_options (guild_id, message_key, enabled, channel_id) VALUES (?, ?, ?, ?)
        ON CONFLICT(guild_id, message_key) DO UPDATE SET
          enabled = excluded.enabled,
          channel_id = excluded.channel_id`)
      .run(guildId, key, options.enabled ? 1 : 0, options.channelId);
  }

  getTranslation(guildId: string, key: string, locale: Locale): MessageTranslation | null {
    const row = this.db
      .prepare(`SELECT content, embed_json FROM message_translations
        WHERE guild_id = ? AND message_key = ? AND locale = ?`)
      .get(guildId, key, locale) as { content: string | null; embed_json: string | null } | undefined;
    if (!row) return null;

    let embed: EmbedTemplate | null = null;
    if (row.embed_json) {
      try {
        embed = JSON.parse(row.embed_json) as EmbedTemplate;
      } catch {
        embed = null;
      }
    }
    return { content: row.content, embed, embedConfigured: row.embed_json !== null };
  }

  setTranslation(guildId: string, key: string, locale: Locale, translation: MessageTranslationInput): void {
    this.db
      .prepare(`INSERT INTO message_translations (guild_id, message_key, locale, content, embed_json)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(guild_id, message_key, locale) DO UPDATE SET
          content = excluded.content,
          embed_json = excluded.embed_json`)
      .run(
        guildId,
        key,
        locale,
        translation.content,
        translation.embed === undefined ? null : JSON.stringify(translation.embed),
      );
  }
}

export const settingsStore = new SettingsStore();
