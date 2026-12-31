# discord-bot

A custom server bot for welcoming new members, moderation, and support tickets. Requires Node.js 22.13 or later.

## Setup

1. Create an application at <https://discord.com/developers/applications>, enable **Server Members Intent** in the Bot section, and copy the token.
2. Invite the bot with the `bot` and `applications.commands` scopes and these permissions: View Channels, Send Messages, Embed Links, Read Message History, Manage Messages, Kick Members, Ban Members, and Moderate Members.
3. Move the bot's role above the roles of members it needs to moderate.
4. Copy `.env.example` to `.env` and set `DISCORD_TOKEN`.

## Configuration

Run `/settings` as a member with the Manage Server permission. The private settings panel lets you choose the server language (Ukrainian or English), set the welcome channel, and configure the support role and moderation log channel. Changes are stored in `data/bot.sqlite` and survive restarts.

The welcome message supports custom text and a complete embed: title, description, color, links, images, author, footer, and fields. The message editor can also configure embeds for ticket messages, moderation responses, and the moderation log. A shared accent color and footer keep those embeds consistent. You can customize or restore built-in text and embeds for Ukrainian and English; slash command descriptions refresh when translations change.

Only `DISCORD_TOKEN` is configured through `.env`. The bot registers slash commands for every server it is in, and `/settings` stores each server's language, welcome and moderation channels, ticket support role, and message translations separately. Welcome templates support `{mention}`, `{user}`, `{server}`, and `{member_count}`. Ticket and moderation templates also support values such as `{thread}`, `{supportRole}`, `{duration}`, `{count}`, `{id}`, `{reason}`, `{moderator}`, and `{target}`.

## Tickets

1. Choose the support role in `/settings`.
2. Give the bot the Create Private Threads, Send Messages in Threads, and Manage Threads permissions. If the support role cannot be mentioned, also grant Mention @everyone, @here, and All Roles.
3. Run `/ticket-panel` in a text channel visible to all members.

Closed tickets are archived and locked, and their conversation remains in the thread.

## Run

```sh
npm ci
npm run build
npm start
```

Run the tests with `npm test`.

## Commands

`/settings`, `/kick`, `/ban`, `/unban`, `/timeout`, `/untimeout`, `/clear`, `/warn`, `/warnings`, `/unwarn`, `/ticket-panel`

Warnings and server settings are stored in `data/bot.sqlite`, so include this file in backups. Warning history from ProBot is not imported.
