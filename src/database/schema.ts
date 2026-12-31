import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const guildSettings = sqliteTable('guild_settings', {
  guildId: text('guild_id').primaryKey(),
  locale: text('locale').notNull().default('uk'),
});

export const messageOptions = sqliteTable('message_options', {
  guildId: text('guild_id').notNull(),
  messageKey: text('message_key').notNull(),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  channelId: text('channel_id'),
}, (table) => [primaryKey({ columns: [table.guildId, table.messageKey] })]);

export const messageTranslations = sqliteTable('message_translations', {
  guildId: text('guild_id').notNull(),
  messageKey: text('message_key').notNull(),
  locale: text('locale').notNull(),
  content: text('content'),
  embedJson: text('embed_json'),
}, (table) => [primaryKey({ columns: [table.guildId, table.messageKey, table.locale] })]);

export const guildValues = sqliteTable('guild_values', {
  guildId: text('guild_id').notNull(),
  settingKey: text('setting_key').notNull(),
  value: text('value'),
}, (table) => [primaryKey({ columns: [table.guildId, table.settingKey] })]);

export const guildWarnings = sqliteTable('guild_warnings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  guildId: text('guild_id').notNull(),
  userId: text('user_id').notNull(),
  moderatorId: text('moderator_id').notNull(),
  reason: text('reason').notNull(),
  createdAt: integer('created_at').notNull(),
}, (table) => [index('guild_warnings_guild_user_id').on(table.guildId, table.userId, table.id)]);
