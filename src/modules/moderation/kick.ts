import { InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { Command } from '../../core/command.js';
import { config } from '../../config.js';
import { localizedDescription, renderMessage } from '../../i18n/render.js';
import { canModerate } from './guard.js';
import { logAction } from './log.js';

export const kick: Command = {
  get data() {
    return new SlashCommandBuilder()
    .setName('kick')
    .setDescription(localizedDescription(config.guildId, 'moderation.kick.command-description').value)
    .setDescriptionLocalizations(localizedDescription(config.guildId, 'moderation.kick.command-description').localizations)
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption((o) => o.setName('user')
      .setDescription(localizedDescription(config.guildId, 'moderation.option.user').value)
      .setDescriptionLocalizations(localizedDescription(config.guildId, 'moderation.option.user').localizations)
      .setRequired(true))
    .addStringOption((o) => o.setName('reason')
      .setDescription(localizedDescription(config.guildId, 'moderation.option.reason').value)
      .setDescriptionLocalizations(localizedDescription(config.guildId, 'moderation.option.reason').localizations)
      .setMaxLength(400));
  },
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = interaction.options.getMember('user');
    const reason = interaction.options.getString('reason') ?? undefined;
    if (!target || !target.kickable || !canModerate(interaction.member, target)) {
      await interaction.editReply(renderMessage(interaction.guildId, 'moderation.kick.unable'));
      return;
    }
    await target.kick(reason);
    await logAction(interaction.guild, 'kick', interaction.user, `${target.user}`, reason);
    await interaction.editReply(renderMessage(interaction.guildId, 'moderation.kick.success', { user: target.user.tag }));
  },
};
