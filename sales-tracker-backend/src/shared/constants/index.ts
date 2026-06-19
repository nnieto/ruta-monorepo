export const BOT_MESSAGES = {
  WELCOME:
    '👋 Welcome to Sales Tracker Bot!\nUse /help to see available commands.',
  HELP: [
    '📋 Available commands:',
    '/start - Show welcome message',
    '/help  - Show this help menu',
    '/status - Check bot status',
  ].join('\n'),
  STATUS_OK: '✅ Bot is running correctly.',
} as const;

export const DB_CONSTRAINTS = {
  MAX_VARCHAR_LENGTH: 255,
} as const;
