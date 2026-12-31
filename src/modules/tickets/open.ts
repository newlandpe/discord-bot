import {
  ActionRowBuilder, ButtonBuilder, ButtonInteraction, ButtonStyle, ChannelType,
  MessageFlags, ThreadAutoArchiveDuration,
} from 'discord.js';
import { config } from '../../config.js';
import { renderMessage, text } from '../../i18n/render.js';
import { settingsStore } from '../../settings/store.js';
import { isTicketOf, ticketName } from './name.js';

export const closeTicketId = 'ticket:close';

// Не дає подвійному натисканню створити два треди.
const pending = new Set<string>();

export async function openTicket(interaction: ButtonInteraction<'cached'>): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const { channel, user } = interaction;
  const roleId = settingsStore.getValueOrFallback(interaction.guildId, 'tickets.support-role-id', config.ticketSupportRoleId);
  if (!roleId || channel?.type !== ChannelType.GuildText) {
    await interaction.editReply(renderMessage(interaction.guildId, 'ticket.unconfigured'));
    return;
  }
  if (pending.has(user.id)) {
    await interaction.editReply(renderMessage(interaction.guildId, 'ticket.already-creating'));
    return;
  }

  pending.add(user.id);
  try {
    const { threads } = await channel.threads.fetchActive();
    const existing = threads.find((thread) => isTicketOf(thread.name, user.id));
    if (existing) {
      await interaction.editReply(renderMessage(interaction.guildId, 'ticket.already-open', { thread: existing.toString() }));
      return;
    }

    const thread = await channel.threads.create({
      name: ticketName(user.username, user.id),
      type: ChannelType.PrivateThread,
      invitable: false,
      autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek,
    });
    await thread.members.add(user.id);
    const button = new ButtonBuilder()
      .setCustomId(closeTicketId)
      .setLabel(text(interaction.guildId, 'ticket.close.button'))
      .setEmoji('🔒')
      .setStyle(ButtonStyle.Secondary);
    await thread.send({
      ...renderMessage(interaction.guildId, 'ticket.thread.prompt', {
        user: `<@${user.id}>`,
        supportRole: roleId,
      }),
      components: [new ActionRowBuilder<ButtonBuilder>().addComponents(button)],
      allowedMentions: { users: [user.id], roles: [roleId] },
    });
    await interaction.editReply(renderMessage(interaction.guildId, 'ticket.created', { thread: thread.toString() }));
  } finally {
    pending.delete(user.id);
  }
}
