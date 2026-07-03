import express from 'express';
import cors from 'cors';
import { initFirebase, centralDb } from './firebase.js';
import { startWhatsAppBot, stopWhatsAppBot, getWhatsAppStatus } from './services/whatsapp.js';
import { startTelegramBot, stopTelegramBot, getTelegramStatus } from './services/telegram.js';
import * as dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Central Firebase
initFirebase();

app.get('/health', (req, res) => {
  res.send('Chatbot Server is running 🚀');
});

// Endpoint to start/stop WhatsApp Bot
app.post('/api/bot/whatsapp/toggle', async (req, res) => {
  const { tenantId, action } = req.body;
  if (!tenantId || !action) {
    return res.status(400).json({ error: 'tenantId and action (start/stop) are required' });
  }

  try {
    if (action === 'start') {
      await startWhatsAppBot(tenantId);
      res.json({ success: true, message: 'WhatsApp bot starting sequence initiated' });
    } else if (action === 'stop') {
      await stopWhatsAppBot(tenantId);
      res.json({ success: true, message: 'WhatsApp bot stopped' });
    } else {
      res.status(400).json({ error: 'Invalid action. Use start or stop.' });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Endpoint to get WhatsApp status and QR
app.get('/api/bot/whatsapp/status', (req, res) => {
  const { tenantId } = req.query;
  if (!tenantId || typeof tenantId !== 'string') {
    return res.status(400).json({ error: 'tenantId is required' });
  }
  const status = getWhatsAppStatus(tenantId);
  res.json(status);
});

// Endpoint to start/stop Telegram Bot
app.post('/api/bot/telegram/toggle', async (req, res) => {
  const { tenantId, action, botToken } = req.body;
  if (!tenantId || !action) {
    return res.status(400).json({ error: 'tenantId and action (start/stop) are required' });
  }

  try {
    if (action === 'start') {
      if (!botToken) {
        return res.status(400).json({ error: 'botToken is required to start Telegram bot' });
      }
      await startTelegramBot(tenantId, botToken);
      // Save token to DB
      await centralDb.doc(`tenants/${tenantId}/system/settings`).set({ telegramBotToken: botToken }, { merge: true });
      res.json({ success: true, message: 'Telegram bot started' });
    } else if (action === 'stop') {
      stopTelegramBot(tenantId);
      // Remove token from DB
      await centralDb.doc(`tenants/${tenantId}/system/settings`).set({ telegramBotToken: null }, { merge: true });
      res.json({ success: true, message: 'Telegram bot stopped' });
    } else {
      res.status(400).json({ error: 'Invalid action. Use start or stop.' });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Endpoint to get Telegram status
app.get('/api/bot/telegram/status', async (req, res) => {
  const { tenantId } = req.query;
  if (!tenantId || typeof tenantId !== 'string') {
    return res.status(400).json({ error: 'tenantId is required' });
  }
  const status: any = getTelegramStatus(tenantId);
  try {
    const doc = await centralDb.doc(`tenants/${tenantId}/system/settings`).get();
    if (doc.exists) {
      status.token = doc.data()?.telegramBotToken || "";
    }
  } catch (err) {
    console.error("Error fetching TG token:", err);
  }
  res.json(status);
});

import * as fs from 'fs';
import path, { dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`🤖 Chatbot Server is running on port ${PORT}`);
  
  // Auto-start WhatsApp bots for all existing tenant sessions
  const rootDir = path.join(__dirname, '../../');
  fs.readdirSync(rootDir).forEach(file => {
    if (file.startsWith('auth_info_baileys_')) {
      const tenantId = file.replace('auth_info_baileys_', '');
      console.log(`Auto-starting WhatsApp bot for tenant: ${tenantId}`);
      startWhatsAppBot(tenantId).catch(err => console.error(`Failed to auto-start ${tenantId}:`, err));
    }
  });

  // Auto-start Telegram bots
  centralDb.collection('tenants').get().then(snap => {
    snap.docs.forEach(async doc => {
      const tenantId = doc.id;
      try {
        const settingsDoc = await centralDb.doc(`tenants/${tenantId}/system/settings`).get();
        const data = settingsDoc.data();
        if (data && data.telegramBotToken) {
          console.log(`Auto-starting Telegram bot for tenant: ${tenantId}`);
          startTelegramBot(tenantId, data.telegramBotToken).catch(err => console.error(err));
        }
      } catch (err) {
        // ignore
      }
    });
  }).catch(err => console.error("Failed to load telegram bots:", err));
});
