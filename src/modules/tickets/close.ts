import { ButtonInteraction, MessageFlags, PermissionFlagsBits } from 'discord.js';
import { config } from '../../config.js';
import { renderMessage } from '../../i18n/render.js';
import { settingsStore } from '../../settings/store.js';
import { logAction } from '../moderation/log.js';
import { isTicketOf } from './name.js';

export async function closeTicket(interaction: ButtonInteraction<'cached'>): Promise<void> {
  const { channel, member, user } = interaction;
  if (!channel?.isThread()) return;

  const supportRoleId = settingsStore.getValueOrFallback(interaction.guildId, 'tickets.support-role-id', config.ticketSupportRoleId);
  const allowed =
    isTicketOf(channel.name, user.id) ||
    (supportRoleId !== null && member.roles.cache.has(supportRoleId)) ||
    interaction.memberPermissions.has(PermissionFlagsBits.ManageThreads);
  if (!allowed) {
    await interaction.reply({
      ...renderMessage(interaction.guildId, 'ticket.close.denied'),
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.reply({
    ...renderMessage(interaction.guildId, 'ticket.close.announcement', { user: `<@${user.id}>` }),
    allowedMentions: { users: [user.id] },
  });
  await logAction(interaction.guild, 'ticket-closed', user, `${channel}`);
  await channel.edit({ locked: true, archived: true });
}
