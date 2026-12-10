import { EmbedBuilder, Guild, User } from 'discord.js';
import { config } from '../../config.js';

export async function logAction(guild: Guild, action: string, moderator: User, target: string, reason?: string): Promise<void> {
  if (!config.modLogChannelId) return;

  try {
    const channel = await guild.channels.fetch(config.modLogChannelId);
    if (!channel?.isSendable()) return;
    const embed = new EmbedBuilder()
      .setTitle(action)
      .addFields(
        { name: 'Модератор', value: `${moderator}`, inline: true },
        { name: 'Ціль', value: target, inline: true },
        { name: 'Причина', value: reason ?? 'Не вказано' },
      )
      .setTimestamp();
    await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
  } catch (error) {
    console.error(error);
  }
}
