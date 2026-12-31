import { Guild, User } from 'discord.js';
import { config } from '../../config.js';
import { renderMessage, text } from '../../i18n/render.js';
import { settingsStore } from '../../settings/store.js';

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
    const message = renderMessage(guild.id, 'moderation.log.entry', {
      action: text(guild.id, `moderation.log.${actionKey}`, variables),
      moderator: `${moderator}`,
      target,
      reason: reason ?? text(guild.id, 'moderation.log.not-specified'),
    });
    if (message.embeds?.length) message.embeds[0].setTimestamp();
    await channel.send(message);
  } catch (error) {
    console.error(error);
  }
}
