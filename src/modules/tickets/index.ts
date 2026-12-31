import { Client, Events, MessageFlags } from 'discord.js';
import { closeTicket } from './close.js';
import { closeTicketId, openTicket } from './open.js';
import { openTicketId } from './panel.js';
import { renderMessage } from '../../i18n/render.js';

export function registerTickets(client: Client): void {
  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isButton() || !interaction.inCachedGuild()) return;

    try {
      if (interaction.customId === openTicketId) await openTicket(interaction);
      else if (interaction.customId === closeTicketId) await closeTicket(interaction);
    } catch (error) {
      console.error(error);
      const reply = { ...renderMessage(interaction.guildId, 'common.ticket-error'), flags: MessageFlags.Ephemeral } as const;
      await (interaction.replied || interaction.deferred
        ? interaction.followUp(reply)
        : interaction.reply(reply)
      ).catch(console.error);
    }
  });
}
