# discord-bot

A custom server bot for welcoming new members, moderation, and support tickets. Requires Node.js 22.13 or later.

## Setup

1. Create an application at <https://discord.com/developers/applications>, enable **Server Members Intent** in the Bot section, and copy the token.
2. Invite the bot with the `bot` and `applications.commands` scopes and these permissions: View Channels, Send Messages, Embed Links, Read Message History, Manage Messages, Kick Members, Ban Members, and Moderate Members.
3. Move the bot's role above the roles of members it needs to moderate.
4. Copy `.env.example` to `.env` and fill it in. `MOD_LOG_CHANNEL_ID` is optional.

## Tickets

1. Set `TICKET_SUPPORT_ROLE_ID` in `.env` to the role that handles tickets.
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

`/kick`, `/ban`, `/unban`, `/timeout`, `/untimeout`, `/clear`, `/warn`, `/warnings`, `/unwarn`, `/ticket-panel`

Warnings are stored in `data/bot.sqlite`, so include this file in backups. Warning history from ProBot is not imported.
