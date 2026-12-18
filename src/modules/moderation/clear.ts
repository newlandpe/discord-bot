import { InteractionContextType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { Command } from '../../core/command.js';
import { logAction } from './log.js';

export const clear: Command = {
  data: new SlashCommandBuilder()
    .setName('clear')
    .setDescription('Видалити останні повідомлення в каналі')
    .setContexts(InteractionContextType.Guild)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption((o) => o.setName('count').setDescription('Скільки (1–100)').setRequired(true).setMinValue(1).setMaxValue(100)),
  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const { channel } = interaction;
    if (!channel || channel.isDMBased()) {
      await interaction.editReply('Тут очищення недоступне.');
      return;
    }
    // Discord не дає масово видаляти повідомлення, старші за 14 днів.
    const deleted = await channel.bulkDelete(interaction.options.getInteger('count', true), true);
    await logAction(interaction.guild, `Clear (${deleted.size})`, interaction.user, `${channel}`);
    await interaction.editReply(`Видалено повідомлень: ${deleted.size}.`);
  },
};
