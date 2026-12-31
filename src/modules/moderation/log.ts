import { EmbedBuilder, Guild, User } from 'discord.js';
import { config } from '../../config.js';
import { text } from '../../i18n/render.js';
import { settingsStore } from '../../settings/store.js';
import { getGuildTheme } from '../../settings/theme.js';

export async function logAction(
  guild: Guild,
  actionKey: string,
  moderator: User,
  target: string,
  reason?: string,
  variables: Record<string, string | number> = {},
): Promise<void> {
  const channelId = settingsStore.getValueOrFallback(guild.id, 'moderation.log-channel-id', config.modLogChannelId);
  if (!channelId) return;

  try {
    const channel = await guild.channels.fetch(channelId);
    if (!channel?.isSendable()) return;
    const embed = new EmbedBuilder()
      .setTitle(text(guild.id, `moderation.log.${actionKey}`, variables))
      .setColor(getGuildTheme(guild.id).accentColor)
      .addFields(
        { name: text(guild.id, 'moderation.log.moderator'), value: `${moderator}`, inline: true },
        { name: text(guild.id, 'moderation.log.target'), value: target, inline: true },
        { name: text(guild.id, 'moderation.log.reason'), value: reason ?? text(guild.id, 'moderation.log.not-specified') },
      )
      .setTimestamp();
    await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
  } catch (error) {
    console.error(error);
  }
}
