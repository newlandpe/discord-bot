import { InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { Command } from '../../core/command.js';
import { localizedDescription, renderMessage } from '../../i18n/render.js';
import { canModerate } from './guard.js';
import { logAction } from './log.js';

export const ban: Command = {
  dataFor(guildId: string) {
    return new SlashCommandBuilder()
    .setName('ban')
    .setDescription(localizedDescription(guildId, 'moderation.ban.command-description').value)
    .setDescriptionLocalizations(localizedDescription(guildId, 'moderation.ban.command-description').localizations)
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((o) => o.setName('user')
      .setDescription(localizedDescription(guildId, 'moderation.option.user').value)
      .setDescriptionLocalizations(localizedDescription(guildId, 'moderation.option.user').localizations)
      .setRequired(true))
    .addStringOption((o) => o.setName('reason')
      .setDescription(localizedDescription(guildId, 'moderation.option.reason').value)
      .setDescriptionLocalizations(localizedDescription(guildId, 'moderation.option.reason').localizations)
      .setMaxLength(400));
  },
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const user = interaction.options.getUser('user', true);
    const member = interaction.options.getMember('user');
    const reason = interaction.options.getString('reason') ?? undefined;
    // Учасника, який уже вийшов із сервера, також можна заблокувати.
    if (member && (!member.bannable || !canModerate(interaction.member, member))) {
      await interaction.editReply(renderMessage(interaction.guildId, 'moderation.ban.unable'));
      return;
    }
    await interaction.guild.members.ban(user, { reason });
    await logAction(interaction.guild, 'ban', interaction.user, `${user}`, reason);
    await interaction.editReply(renderMessage(interaction.guildId, 'moderation.ban.success', { user: user.tag }));
  },
};

export const unban: Command = {
  dataFor(guildId: string) {
    return new SlashCommandBuilder()
    .setName('unban')
    .setDescription(localizedDescription(guildId, 'moderation.unban.command-description').value)
    .setDescriptionLocalizations(localizedDescription(guildId, 'moderation.unban.command-description').localizations)
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((o) => o.setName('user')
      .setDescription(localizedDescription(guildId, 'moderation.option.user').value)
      .setDescriptionLocalizations(localizedDescription(guildId, 'moderation.option.user').localizations)
      .setRequired(true));
  },
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const user = interaction.options.getUser('user', true);
    await interaction.guild.members.unban(user);
    await logAction(interaction.guild, 'unban', interaction.user, `${user}`);
    await interaction.editReply(renderMessage(interaction.guildId, 'moderation.unban.success', { user: user.tag }));
  },
};
