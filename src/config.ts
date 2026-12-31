function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const config = {
  token: required('DISCORD_TOKEN'),
  guildId: required('GUILD_ID'),
  welcomeChannelId: process.env.WELCOME_CHANNEL_ID || null,
  modLogChannelId: process.env.MOD_LOG_CHANNEL_ID || null,
  ticketSupportRoleId: process.env.TICKET_SUPPORT_ROLE_ID || null,
};
