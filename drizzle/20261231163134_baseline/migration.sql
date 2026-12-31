CREATE TABLE IF NOT EXISTS `guild_settings` (
	`guild_id` text PRIMARY KEY,
	`locale` text DEFAULT 'uk' NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `guild_values` (
	`guild_id` text NOT NULL,
	`setting_key` text NOT NULL,
	`value` text,
	CONSTRAINT `guild_values_pk` PRIMARY KEY(`guild_id`, `setting_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `guild_warnings` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`guild_id` text NOT NULL,
	`user_id` text NOT NULL,
	`moderator_id` text NOT NULL,
	`reason` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `message_options` (
	`guild_id` text NOT NULL,
	`message_key` text NOT NULL,
	`enabled` integer DEFAULT true NOT NULL,
	`channel_id` text,
	CONSTRAINT `message_options_pk` PRIMARY KEY(`guild_id`, `message_key`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `message_translations` (
	`guild_id` text NOT NULL,
	`message_key` text NOT NULL,
	`locale` text NOT NULL,
	`content` text,
	`embed_json` text,
	CONSTRAINT `message_translations_pk` PRIMARY KEY(`guild_id`, `message_key`, `locale`)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `guild_warnings_guild_user_id` ON `guild_warnings` (`guild_id`,`user_id`,`id`);
