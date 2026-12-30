# discord-bot

Власний бот сервера: привітання новачків, модерація та звернення. Потрібен Node.js 22.13 або новіший.

## Налаштування

1. Створіть застосунок на <https://discord.com/developers/applications>, у розділі Bot увімкніть **Server Members Intent** і скопіюйте токен.
2. Запросіть бота зі scope `bot` та `applications.commands` і правами: View Channels, Send Messages, Embed Links, Read Message History, Manage Messages, Kick Members, Ban Members, Moderate Members.
3. Поставте роль бота вище за ролі учасників, яких він має модерувати.
4. Скопіюйте `.env.example` у `.env` і заповніть. `MOD_LOG_CHANNEL_ID` необов’язковий.

## Звернення

1. Вкажіть у `.env` `TICKET_SUPPORT_ROLE_ID`: роль, яка відповідає на звернення.
2. Додайте боту права Create Private Threads, Send Messages in Threads і Manage Threads. Якщо роль підтримки не можна згадувати, потрібне ще Mention @everyone, @here, and All Roles.
3. Виконайте `/ticket-panel` у текстовому каналі, який бачать усі учасники.

Закрите звернення архівується й блокується, а переписка лишається в треді.

## Запуск

```sh
npm ci
npm run build
npm start
```

Тести: `npm test`.

## Команди

`/kick`, `/ban`, `/unban`, `/timeout`, `/untimeout`, `/clear`, `/warn`, `/warnings`, `/unwarn`, `/ticket-panel`

Попередження зберігаються в `data/bot.sqlite`, тож цей файл варто включити в резервні копії. Історія з ProBot сюди не переноситься.
