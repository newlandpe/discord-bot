import { InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { Command } from '../../core/command.js';
import { config } from '../../config.js';
import { localizedDescription, renderMessage } from '../../i18n/render.js';
import { parseDuration } from './duration.js';
import { canModerate } from './guard.js';
import { logAction } from './log.js';

export const timeout: Command = {
  get data() {
    return new SlashCommandBuilder()
    .setName('timeout')
    .setDescription(localizedDescription(config.guildId, 'moderation.timeout.command-description').value)
    .setDescriptionLocalizations(localizedDescription(config.guildId, 'moderation.timeout.command-description').localizations)
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user')
      .setDescription(localizedDescription(config.guildId, 'moderation.option.user').value)
      .setDescriptionLocalizations(localizedDescription(config.guildId, 'moderation.option.user').localizations)
      .setRequired(true))
    .addStringOption((o) => o.setName('duration')
      .setDescription(localizedDescription(config.guildId, 'moderation.option.duration').value)
      .setDescriptionLocalizations(localizedDescription(config.guildId, 'moderation.option.duration').localizations)
      .setRequired(true))
    .addStringOption((o) => o.setName('reason')
      .setDescription(localizedDescription(config.guildId, 'moderation.option.reason').value)
      .setDescriptionLocalizations(localizedDescription(config.guildId, 'moderation.option.reason').localizations)
      .setMaxLength(400));
  },
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = interaction.options.getMember('user');
    const duration = interaction.options.getString('duration', true);
    const reason = interaction.options.getString('reason') ?? undefined;
    const ms = parseDuration(duration);
    if (ms === null) {
      await interaction.editReply(renderMessage(interaction.guildId, 'moderation.timeout.invalid-duration'));
      return;
    }
    if (!target || !target.moderatable || !canModerate(interaction.member, target)) {
      await interaction.editReply(renderMessage(interaction.guildId, 'moderation.timeout.unable'));
      return;
    }
    await target.timeout(ms, reason);
    await logAction(interaction.guild, 'timeout', interaction.user, `${target.user}`, reason, { duration });
    await interaction.editReply(renderMessage(interaction.guildId, 'moderation.timeout.success', { user: target.user.tag, duration }));
  },
};

export const untimeout: Command = {
  get data() {
    return new SlashCommandBuilder()
    .setName('untimeout')
    .setDescription(localizedDescription(config.guildId, 'moderation.untimeout.command-description').value)
    .setDescriptionLocalizations(localizedDescription(config.guildId, 'moderation.untimeout.command-description').localizations)
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user')
      .setDescription(localizedDescription(config.guildId, 'moderation.option.user').value)
      .setDescriptionLocalizations(localizedDescription(config.guildId, 'moderation.option.user').localizations)
      .setRequired(true));
  },
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = interaction.options.getMember('user');
    if (!target || !target.moderatable || !canModerate(interaction.member, target)) {
      await interaction.editReply(renderMessage(interaction.guildId, 'moderation.untimeout.unable'));
      return;
    }
    await target.timeout(null);
    await logAction(interaction.guild, 'untimeout', interaction.user, `${target.user}`);
    await interaction.editReply(renderMessage(interaction.guildId, 'moderation.untimeout.success', { user: target.user.tag }));
  },
};
