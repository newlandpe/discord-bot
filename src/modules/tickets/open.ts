import {
  ActionRowBuilder, ButtonBuilder, ButtonInteraction, ButtonStyle, ChannelType,
  MessageFlags, ThreadAutoArchiveDuration,
} from 'discord.js';
import { config } from '../../config.js';
import { isTicketOf, ticketName } from './name.js';

export const closeTicketId = 'ticket:close';

// Не дає подвійному натисканню створити два треди.
const pending = new Set<string>();

export async function openTicket(interaction: ButtonInteraction<'cached'>): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const { channel, user } = interaction;
  const roleId = config.ticketSupportRoleId;
  if (!roleId || channel?.type !== ChannelType.GuildText) {
    await interaction.editReply('Звернення ще не налаштовані.');
    return;
  }
  if (pending.has(user.id)) {
    await interaction.editReply('Звернення вже створюється.');
    return;
  }

  pending.add(user.id);
  try {
    const { threads } = await channel.threads.fetchActive();
    const existing = threads.find((thread) => isTicketOf(thread.name, user.id));
    if (existing) {
      await interaction.editReply(`У вас уже є відкрите звернення: ${existing}`);
      return;
    }

    const thread = await channel.threads.create({
      name: ticketName(user.username, user.id),
      type: ChannelType.PrivateThread,
      invitable: false,
      autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek,
    });
    await thread.members.add(user.id);
    const button = new ButtonBuilder().setCustomId(closeTicketId).setLabel('Закрити').setEmoji('🔒').setStyle(ButtonStyle.Secondary);
    await thread.send({
      content: `${user}, опишіть ваше питання. <@&${roleId}> відповість тут.`,
      components: [new ActionRowBuilder<ButtonBuilder>().addComponents(button)],
      allowedMentions: { users: [user.id], roles: [roleId] },
    });
    await interaction.editReply(`Звернення створено: ${thread}`);
  } finally {
    pending.delete(user.id);
  }
}
