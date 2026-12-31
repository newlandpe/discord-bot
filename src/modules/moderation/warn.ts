import { mkdirSync } from 'node:fs';
import { InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { Command } from '../../core/command.js';
import { localizedDescription, renderMessage, text } from '../../i18n/render.js';
import { canModerate } from './guard.js';
import { logAction } from './log.js';
import { WarningStore } from './warnings.js';

mkdirSync('data', { recursive: true });
const store = new WarningStore('data/bot.sqlite');

export const warn: Command = {
  dataFor(guildId: string) {
    return new SlashCommandBuilder()
    .setName('warn')
    .setDescription(localizedDescription(guildId, 'moderation.warn.command-description').value)
    .setDescriptionLocalizations(localizedDescription(guildId, 'moderation.warn.command-description').localizations)
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user')
      .setDescription(localizedDescription(guildId, 'moderation.option.user').value)
      .setDescriptionLocalizations(localizedDescription(guildId, 'moderation.option.user').localizations)
      .setRequired(true))
    .addStringOption((o) => o.setName('reason')
      .setDescription(localizedDescription(guildId, 'moderation.option.reason').value)
      .setDescriptionLocalizations(localizedDescription(guildId, 'moderation.option.reason').localizations)
      .setRequired(true)
      .setMaxLength(300));
  },
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = interaction.options.getMember('user');
    const reason = interaction.options.getString('reason', true);
    if (!target || !canModerate(interaction.member, target)) {
      await interaction.editReply(text(interaction.guildId, 'moderation.warn.unable'));
      return;
    }
    store.add(interaction.guildId, target.id, interaction.user.id, reason);
    await logAction(interaction.guild, 'warn', interaction.user, `${target.user}`, reason);
    await interaction.editReply(text(interaction.guildId, 'moderation.warn.success', { user: target.user.tag }));
  },
};

export const warnings: Command = {
  dataFor(guildId: string) {
    return new SlashCommandBuilder()
    .setName('warnings')
    .setDescription(localizedDescription(guildId, 'moderation.warnings.command-description').value)
    .setDescriptionLocalizations(localizedDescription(guildId, 'moderation.warnings.command-description').localizations)
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('user')
      .setDescription(localizedDescription(guildId, 'moderation.option.user').value)
      .setDescriptionLocalizations(localizedDescription(guildId, 'moderation.option.user').localizations)
      .setRequired(true));
  },
  async execute(interaction) {
    const user = interaction.options.getUser('user', true);
    const lines = store
      .list(interaction.guildId, user.id)
      .map((w) => text(interaction.guildId, 'moderation.warnings.item', {
        id: w.id,
        date: `<t:${Math.floor(w.createdAt / 1000)}:d>`,
        moderator: `<@${w.moderatorId}>`,
        reason: w.reason,
      }));
    await interaction.reply({
      ...(lines.length
        ? { content: lines.join('\n').slice(0, 2000) }
        : renderMessage(interaction.guildId, 'moderation.warnings.empty')),
      flags: MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  },
};

export const unwarn: Command = {
  dataFor(guildId: string) {
    return new SlashCommandBuilder()
    .setName('unwarn')
    .setDescription(localizedDescription(guildId, 'moderation.unwarn.command-description').value)
    .setDescriptionLocalizations(localizedDescription(guildId, 'moderation.unwarn.command-description').localizations)
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addIntegerOption((o) => o.setName('id')
      .setDescription(localizedDescription(guildId, 'moderation.option.warning-id').value)
      .setDescriptionLocalizations(localizedDescription(guildId, 'moderation.option.warning-id').localizations)
      .setRequired(true));
  },
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const id = interaction.options.getInteger('id', true);
    const removed = store.remove(interaction.guildId, id);
    if (removed) await logAction(interaction.guild, 'unwarn', interaction.user, `#${id}`);
    await interaction.editReply(renderMessage(
      interaction.guildId,
      removed ? 'moderation.unwarn.removed' : 'moderation.unwarn.missing',
      { id },
    ));
  },
};
