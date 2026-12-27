import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, InteractionContextType,
  MessageFlags, PermissionFlagsBits, SlashCommandBuilder,
} from 'discord.js';
import type { Command } from '../../core/command.js';

export const openTicketId = 'ticket:open';

export const ticketPanel: Command = {
  data: new SlashCommandBuilder()
    .setName('ticket-panel')
    .setDescription('Опублікувати кнопку звернення в цьому каналі')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const { channel } = interaction;
    if (channel?.type !== ChannelType.GuildText) {
      await interaction.editReply('Панель можна створити лише в текстовому каналі.');
      return;
    }
    const button = new ButtonBuilder().setCustomId(openTicketId).setLabel('Створити звернення').setEmoji('🎫').setStyle(ButtonStyle.Primary);
    await channel.send({
      content: 'Маєте питання чи скаргу? Натисніть кнопку, і відкриється приватне звернення.',
      components: [new ActionRowBuilder<ButtonBuilder>().addComponents(button)],
    });
    await interaction.editReply('Панель опубліковано.');
  },
};
