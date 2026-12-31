import { Client, Events, GatewayIntentBits, MessageFlags } from 'discord.js';
import { commands } from './commands.js';
import { config } from './config.js';
import { registerTickets } from './modules/tickets/index.js';
import { registerWelcome } from './modules/welcome.js';
import { registerSettings } from './modules/settings/index.js';
import { text } from './i18n/render.js';

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });

client.once(Events.ClientReady, async (ready) => {
  const guild = await ready.guilds.fetch(config.guildId);
  await guild.commands.set(commands.map((command) => command.data.toJSON()));
  console.log(`Logged in as ${ready.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || !interaction.inCachedGuild()) return;
  const command = commands.find((item) => item.data.name === interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(error);
    const reply = { content: text(interaction.guildId, 'common.command-error'), flags: MessageFlags.Ephemeral } as const;
    await (interaction.replied || interaction.deferred
      ? interaction.followUp(reply)
      : interaction.reply(reply)
    ).catch(console.error);
  }
});

registerWelcome(client);
registerTickets(client);
registerSettings(client);
client.on(Events.Error, console.error);

await client.login(config.token);
