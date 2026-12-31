import { InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { Command } from '../../core/command.js';
import { config } from '../../config.js';
import { localizedDescription, renderMessage } from '../../i18n/render.js';
import { logAction } from './log.js';

export const clear: Command = {
  get data() {
    return new SlashCommandBuilder()
    .setName('clear')
    .setDescription(localizedDescription(config.guildId, 'moderation.clear.command-description').value)
    .setDescriptionLocalizations(localizedDescription(config.guildId, 'moderation.clear.command-description').localizations)
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((o) => o.setName('count')
      .setDescription(localizedDescription(config.guildId, 'moderation.option.count').value)
      .setDescriptionLocalizations(localizedDescription(config.guildId, 'moderation.option.count').localizations)
      .setRequired(true)
      .setMinValue(1)
      .setMaxValue(100));
  },
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const { channel } = interaction;
    if (!channel || channel.isDMBased()) {
      await interaction.editReply(renderMessage(interaction.guildId, 'moderation.clear.unavailable'));
      return;
    }
    // Discord не дає масово видаляти повідомлення, старші за 14 днів.
    const deleted = await channel.bulkDelete(interaction.options.getInteger('count', true), true);
    await logAction(interaction.guild, 'clear', interaction.user, `${channel}`, undefined, { count: deleted.size });
    await interaction.editReply(renderMessage(interaction.guildId, 'moderation.clear.success', { count: deleted.size }));
  },
};
