import { Telegraf } from 'telegraf';
import { handleIncomingQuery } from './queryHandler.js';

const activeBots: Record<string, Telegraf> = {};

/**
 * Starts a Telegram bot for a specific tenant
 * @param tenantId The tenant/license key
 * @param botToken The Telegram Bot Token (usually stored in the tenant's config in Firestore)
 */
export const startTelegramBot = async (tenantId: string, botToken: string) => {
  if (activeBots[tenantId]) {
    console.log(`Telegram bot already running for tenant: ${tenantId}`);
    return;
  }

  try {
    const bot = new Telegraf(botToken);

    bot.start((ctx) => {
      ctx.reply(`أهلاً بك في المساعد الآلي لمتجرك 🤖
يمكنك سؤالي عن:
- "أريد فاتورة العميل [اسم العميل]"
- "كم مبيعات اليوم؟"
- "ما هي نواقص المخزن؟"`);
    });

    bot.on('text', async (ctx) => {
      const text = ctx.message.text;
      console.log(`Received Telegram message for tenant ${tenantId}:`, text);
      const replyText = await handleIncomingQuery(text, tenantId);
      ctx.reply(replyText);
    });

    bot.launch().catch((err) => {
      console.error(`Error launching bot for tenant ${tenantId}:`, err);
      delete activeBots[tenantId];
    });

    activeBots[tenantId] = bot;
    console.log(`Telegram bot started for tenant ${tenantId}`);
    
    // Enable graceful stop
    process.once('SIGINT', () => bot.stop('SIGINT'));
    process.once('SIGTERM', () => bot.stop('SIGTERM'));

  } catch (err) {
    console.error(`Failed to start Telegram bot for tenant ${tenantId}:`, err);
  }
};

export const stopTelegramBot = (tenantId: string) => {
  const bot = activeBots[tenantId];
  if (bot) {
    bot.stop('API request');
    delete activeBots[tenantId];
    console.log(`Telegram bot stopped for tenant ${tenantId}`);
  }
};

export const getTelegramStatus = (tenantId: string) => {
  return {
    status: activeBots[tenantId] ? 'connected' : 'disconnected'
  };
};
