import { InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { Command } from '../../core/command.js';
import { canModerate } from './guard.js';
import { logAction } from './log.js';

export const ban: Command = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Заблокувати користувача')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((o) => o.setName('user').setDescription('Користувач').setRequired(true))
    .addStringOption((o) => o.setName('reason').setDescription('Причина').setMaxLength(400)),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const user = interaction.options.getUser('user', true);
    const member = interaction.options.getMember('user');
    const reason = interaction.options.getString('reason') ?? undefined;
    // Учасника, який уже вийшов із сервера, також можна заблокувати.
    if (member && (!member.bannable || !canModerate(interaction.member, member))) {
      await interaction.editReply('Цього учасника неможливо заблокувати.');
      return;
    }
    await interaction.guild.members.ban(user, { reason });
    await logAction(interaction.guild, 'Ban', interaction.user, `${user}`, reason);
    await interaction.editReply(`${user.tag} заблоковано.`);
  },
};

export const unban: Command = {
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Розблокувати користувача')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption((o) => o.setName('user').setDescription('Користувач або його ID').setRequired(true)),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const user = interaction.options.getUser('user', true);
    await interaction.guild.members.unban(user);
    await logAction(interaction.guild, 'Unban', interaction.user, `${user}`);
    await interaction.editReply(`${user.tag} розблоковано.`);
  },
};
