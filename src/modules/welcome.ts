import { Client, Events } from 'discord.js';
import { config } from '../config.js';
import { renderMessage } from '../i18n/render.js';
import { settingsStore } from '../settings/store.js';

export function registerWelcome(client: Client): void {
  client.on(Events.GuildMemberAdd, async (member) => {
    if (member.guild.id !== config.guildId || member.user.bot) return;

    try {
      const options = settingsStore.getMessageOptions(member.guild.id, 'welcome');
      if (!options.enabled) return;

      const channelId = options.channelId ?? config.welcomeChannelId;
      if (!channelId) return;
      const channel = await member.guild.channels.fetch(channelId);
      if (!channel?.isSendable()) return;
      const message = renderMessage(member.guild.id, 'welcome.message', {
        mention: `<@${member.id}>`,
        user: member.user.username,
        server: member.guild.name,
        member_count: member.guild.memberCount,
      });
      if (!message.content?.trim() && !message.embeds?.length) return;
      await channel.send({
        ...message,
        allowedMentions: { users: [member.id] },
      });
    } catch (error) {
      console.error(error);
    }
  });
}
