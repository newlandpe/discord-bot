import { ButtonInteraction, MessageFlags, PermissionFlagsBits } from 'discord.js';
import { config } from '../../config.js';
import { text } from '../../i18n/render.js';
import { logAction } from '../moderation/log.js';
import { isTicketOf } from './name.js';

export async function closeTicket(interaction: ButtonInteraction<'cached'>): Promise<void> {
  const { channel, member, user } = interaction;
  if (!channel?.isThread()) return;

  const allowed =
    isTicketOf(channel.name, user.id) ||
    (config.ticketSupportRoleId !== null && member.roles.cache.has(config.ticketSupportRoleId)) ||
    interaction.memberPermissions.has(PermissionFlagsBits.ManageThreads);
  if (!allowed) {
    await interaction.reply({
      content: text(interaction.guildId, 'ticket.close.denied'),
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.reply({
    content: text(interaction.guildId, 'ticket.close.announcement', { user: `<@${user.id}>` }),
    allowedMentions: { users: [user.id] },
  });
  await logAction(interaction.guild, 'Ticket closed', user, `${channel}`);
  await channel.edit({ locked: true, archived: true });
}
