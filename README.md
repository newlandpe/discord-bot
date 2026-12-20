# discord-bot

Власний бот сервера: привітання новачків і модерація. Потрібен Node.js 22.13 або новіший.

## Налаштування

1. Створіть застосунок на <https://discord.com/developers/applications>, у розділі Bot увімкніть **Server Members Intent** і скопіюйте токен.
2. Запросіть бота зі scope `bot` та `applications.commands` і правами: View Channels, Send Messages, Embed Links, Read Message History, Manage Messages, Kick Members, Ban Members, Moderate Members.
3. Поставте роль бота вище за ролі учасників, яких він має модерувати.
4. Скопіюйте `.env.example` у `.env` і заповніть. `MOD_LOG_CHANNEL_ID` необов’язковий.

## Запуск

```sh
npm ci
npm run build
npm start
```

Тести: `npm test`.

## Команди

`/kick`, `/ban`, `/unban`, `/timeout`, `/untimeout`, `/clear`, `/warn`, `/warnings`, `/unwarn`

Попередження зберігаються в `data/bot.sqlite`, тож цей файл варто включити в резервні копії. Історія з ProBot сюди не переноситься.
