import { and, eq } from 'drizzle-orm';
import type { BotDatabase } from '../database/client.js';
import { openDatabase } from '../database/client.js';
import { guildSettings, guildValues, messageOptions, messageTranslations } from '../database/schema.js';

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
  constructor(private readonly db: BotDatabase = openDatabase()) {
  }

  getLocale(guildId: string): Locale {
    const row = this.db
      .select({ locale: guildSettings.locale })
      .from(guildSettings)
      .where(eq(guildSettings.guildId, guildId))
      .get();
    return row?.locale === 'en' ? 'en' : 'uk';
  }

  setLocale(guildId: string, locale: Locale): void {
    this.db
      .insert(guildSettings)
      .values({ guildId, locale })
      .onConflictDoUpdate({ target: guildSettings.guildId, set: { locale } })
      .run();
  }

  getValue(guildId: string, key: string): string | null | undefined {
    const row = this.db
      .select({ value: guildValues.value })
      .from(guildValues)
      .where(and(eq(guildValues.guildId, guildId), eq(guildValues.settingKey, key)))
      .get();
    return row?.value;
  }

  setValue(guildId: string, key: string, value: string | null): void {
    this.db
      .insert(guildValues)
      .values({ guildId, settingKey: key, value })
      .onConflictDoUpdate({ target: [guildValues.guildId, guildValues.settingKey], set: { value } })
      .run();
  }

  getMessageOptions(guildId: string, key: string): MessageOptions {
    const row = this.db
      .select({ enabled: messageOptions.enabled, channelId: messageOptions.channelId })
      .from(messageOptions)
      .where(and(eq(messageOptions.guildId, guildId), eq(messageOptions.messageKey, key)))
      .get();
    return { enabled: row?.enabled ?? true, channelId: row?.channelId ?? null };
  }

  setMessageOptions(guildId: string, key: string, options: MessageOptions): void {
    this.db
      .insert(messageOptions)
      .values({ guildId, messageKey: key, enabled: options.enabled, channelId: options.channelId })
      .onConflictDoUpdate({
        target: [messageOptions.guildId, messageOptions.messageKey],
        set: { enabled: options.enabled, channelId: options.channelId },
      })
      .run();
  }

  getTranslation(guildId: string, key: string, locale: Locale): MessageTranslation | null {
    const row = this.db
      .select({ content: messageTranslations.content, embedJson: messageTranslations.embedJson })
      .from(messageTranslations)
      .where(and(
        eq(messageTranslations.guildId, guildId),
        eq(messageTranslations.messageKey, key),
        eq(messageTranslations.locale, locale),
      ))
      .get();
    if (!row) return null;

    let embed: EmbedTemplate | null = null;
    if (row.embedJson) {
      try {
        embed = JSON.parse(row.embedJson) as EmbedTemplate;
      } catch {
        embed = null;
      }
    }
    return { content: row.content, embed, embedConfigured: row.embedJson !== null };
  }

  setTranslation(guildId: string, key: string, locale: Locale, translation: MessageTranslationInput): void {
    const embedJson = translation.embed === undefined ? null : JSON.stringify(translation.embed) ?? null;
    this.db
      .insert(messageTranslations)
      .values({
        guildId,
        messageKey: key,
        locale,
        content: translation.content,
        embedJson,
      })
      .onConflictDoUpdate({
        target: [messageTranslations.guildId, messageTranslations.messageKey, messageTranslations.locale],
        set: { content: translation.content, embedJson },
      })
      .run();
  }
}

export const settingsStore = new SettingsStore();
