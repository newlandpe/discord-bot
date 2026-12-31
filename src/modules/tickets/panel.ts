import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, InteractionContextType,
  MessageFlags, PermissionFlagsBits, SlashCommandBuilder,
} from 'discord.js';
import type { Command } from '../../core/command.js';
import { text } from '../../i18n/render.js';

export const openTicketId = 'ticket:open';

export const ticketPanel: Command = {
  data: new SlashCommandBuilder()
    .setName('ticket-panel')
    .setDescription('Post a ticket button in this channel.')
    .setDescriptionLocalizations({ uk: 'Опублікувати кнопку звернення в цьому каналі.' })
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const { channel } = interaction;
    if (channel?.type !== ChannelType.GuildText) {
      await interaction.editReply(text(interaction.guildId, 'ticket.panel.text-channel-only'));
      return;
    }
    const button = new ButtonBuilder()
      .setCustomId(openTicketId)
      .setLabel(text(interaction.guildId, 'ticket.panel.button'))
      .setEmoji('🎫')
      .setStyle(ButtonStyle.Primary);
    await channel.send({
      content: text(interaction.guildId, 'ticket.panel.message'),
      components: [new ActionRowBuilder<ButtonBuilder>().addComponents(button)],
      allowedMentions: { parse: [] },
    });
    await interaction.editReply(text(interaction.guildId, 'ticket.panel.published'));
  },
};
