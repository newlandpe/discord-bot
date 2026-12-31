import { Client, DiscordAPIError, Events, GatewayIntentBits, MessageFlags } from 'discord.js';
import { commands } from './commands.js';
import { config } from './config.js';
import { registerTickets } from './modules/tickets/index.js';
import { registerWelcome } from './modules/welcome.js';
import { registerSettings } from './modules/settings/index.js';
import { renderMessage } from './i18n/render.js';

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });

async function syncGuildCommands(guildId: string): Promise<void> {
  const guild = await client.guilds.fetch(guildId);
  await guild.commands.set(commands.map((command) => command.dataFor(guild.id).toJSON()));
}

client.once(Events.ClientReady, async (ready) => {
  for (const guild of ready.guilds.cache.values()) {
    try {
      await syncGuildCommands(guild.id);
    } catch (error) {
      console.error(`Failed to sync commands for guild ${guild.id}`, error);
    }
  }
  console.log(`Logged in as ${ready.user.tag}`);
});

client.on(Events.GuildCreate, (guild) => {
  void syncGuildCommands(guild.id).catch((error: unknown) => {
    console.error(`Failed to sync commands for guild ${guild.id}`, error);
  });
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || !interaction.inCachedGuild()) return;
  const command = commands.find((item) => item.dataFor(interaction.guildId).name === interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (error) {
    if (error instanceof DiscordAPIError && error.code === 10062) {
      console.error(`Command interaction ${interaction.commandName} expired after ${Date.now() - interaction.createdTimestamp} ms`);
      return;
    }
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
