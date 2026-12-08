import { Client, Events } from 'discord.js';
import { config } from '../config.js';

export function registerWelcome(client: Client): void {
  client.on(Events.GuildMemberAdd, async (member) => {
    if (member.guild.id !== config.guildId || member.user.bot) return;

    try {
      const channel = await member.guild.channels.fetch(config.welcomeChannelId);
      if (!channel?.isSendable()) return;
      await channel.send({
        content: `👋 Вітаємо на сервері, ${member}!`,
        allowedMentions: { users: [member.id] },
      });
    } catch (error) {
      console.error(error);
    }
  });
}
