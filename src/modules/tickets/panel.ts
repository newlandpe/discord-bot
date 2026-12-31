import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, InteractionContextType,
  MessageFlags, PermissionFlagsBits, SlashCommandBuilder,
} from 'discord.js';
import type { Command } from '../../core/command.js';
import { config } from '../../config.js';
import { localizedDescription, renderMessage, text } from '../../i18n/render.js';

export const openTicketId = 'ticket:open';

export const ticketPanel: Command = {
  get data() {
    return new SlashCommandBuilder()
    .setName('ticket-panel')
    .setDescription(localizedDescription(config.guildId, 'ticket.panel.command-description').value)
    .setDescriptionLocalizations(localizedDescription(config.guildId, 'ticket.panel.command-description').localizations)
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);
  },
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const { channel } = interaction;
    if (channel?.type !== ChannelType.GuildText) {
      await interaction.editReply(renderMessage(interaction.guildId, 'ticket.panel.text-channel-only'));
      return;
    }
    const button = new ButtonBuilder()
      .setCustomId(openTicketId)
      .setLabel(text(interaction.guildId, 'ticket.panel.button'))
      .setEmoji('🎫')
      .setStyle(ButtonStyle.Primary);
    await channel.send({
      ...renderMessage(interaction.guildId, 'ticket.panel.message'),
      components: [new ActionRowBuilder<ButtonBuilder>().addComponents(button)],
      allowedMentions: { parse: [] },
    });
    await interaction.editReply(renderMessage(interaction.guildId, 'ticket.panel.published'));
  },
};
