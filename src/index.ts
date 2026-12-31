import { Client, Events, GatewayIntentBits, MessageFlags } from 'discord.js';
import { commands } from './commands.js';
import { config } from './config.js';
import { registerTickets } from './modules/tickets/index.js';
import { registerWelcome } from './modules/welcome.js';
import { registerSettings } from './modules/settings/index.js';
import { renderMessage } from './i18n/render.js';

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });

async function syncGuildCommands(): Promise<void> {
  const guild = await client.guilds.fetch(config.guildId);
  await guild.commands.set(commands.map((command) => command.dataFor(guild.id).toJSON()));
}

client.once(Events.ClientReady, async (ready) => {
  await syncGuildCommands();
  console.log(`Logged in as ${ready.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || !interaction.inCachedGuild()) return;
  const command = commands.find((item) => item.dataFor(interaction.guildId).name === interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(error);
    const reply = { ...renderMessage(interaction.guildId, 'common.command-error'), flags: MessageFlags.Ephemeral } as const;
    await (interaction.replied || interaction.deferred
      ? interaction.followUp(reply)
      : interaction.reply(reply)
    ).catch(console.error);
  }
});

registerWelcome(client);
registerTickets(client);
registerSettings(client, syncGuildCommands);
client.on(Events.Error, console.error);

await client.login(config.token);
