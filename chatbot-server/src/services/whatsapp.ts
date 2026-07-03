import makeWASocket, { DisconnectReason, useMultiFileAuthState, Browsers } from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import path, { dirname } from 'path';
import { fileURLToPath } from 'url';
import { handleIncomingQuery } from './queryHandler.js';
import * as fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Store active socket instances by tenantId
const activeSockets: Record<string, ReturnType<typeof makeWASocket>> = {};
// Store active QR codes
const activeQRs: Record<string, string> = {};
// Store connection status
const connectionStatuses: Record<string, string> = {};

export const getWhatsAppStatus = (tenantId: string) => {
  return {
    status: connectionStatuses[tenantId] || 'disconnected',
    qr: activeQRs[tenantId] || null
  };
};

const intentionalStop: Record<string, boolean> = {};

export const startWhatsAppBot = async (tenantId: string) => {
  if (activeSockets[tenantId]) {
    console.log(`WhatsApp bot already running for tenant: ${tenantId}`);
    return;
  }

  const authDir = path.join(__dirname, `../../auth_info_baileys_${tenantId}`);
  const { state, saveCreds } = await useMultiFileAuthState(authDir);

  connectionStatuses[tenantId] = 'connecting';

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: true,
    browser: Browsers.ubuntu('Chrome'), // Fix for 'Check internet connection' error
  });

  activeSockets[tenantId] = sock;

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    
    if (qr) {
      console.log(`QR Code generated for tenant ${tenantId}.`);
      activeQRs[tenantId] = qr;
      connectionStatuses[tenantId] = 'qr_ready';
    }

    if (connection === 'close') {
      const isLoggedOut = (lastDisconnect?.error as Boom)?.output?.statusCode === DisconnectReason.loggedOut;
      const isIntentional = intentionalStop[tenantId];
      const shouldReconnect = !isLoggedOut && !isIntentional;
      
      console.log(`Connection closed for ${tenantId}. LoggedOut: ${isLoggedOut}, Intentional: ${isIntentional}, Reconnecting: ${shouldReconnect}`);
      
      delete activeSockets[tenantId];
      delete activeQRs[tenantId];
      connectionStatuses[tenantId] = 'disconnected';
      
      if (shouldReconnect) {
        startWhatsAppBot(tenantId);
      } else if (isLoggedOut) {
        // If logged out from phone, delete the auth folder
        try {
          fs.rmSync(authDir, { recursive: true, force: true });
          console.log(`Deleted expired auth folder for tenant ${tenantId}`);
        } catch (e) {
          console.error(`Failed to delete auth folder:`, e);
        }
        
        // Automatically start fresh session to generate new QR
        setTimeout(() => {
          startWhatsAppBot(tenantId);
        }, 2000);
      }
    } else if (connection === 'open') {
      console.log(`WhatsApp connected for tenant ${tenantId}`);
      activeSockets[tenantId] = sock;
      delete activeQRs[tenantId];
      connectionStatuses[tenantId] = 'connected';
    }
  });

  sock.ev.on('messages.upsert', async (m) => {
    const msg = m.messages[0];
    if (!msg || !msg.message || msg.key.fromMe) return;

    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    if (!text) return;

    console.log(`Received message for tenant ${tenantId}:`, text);

    // Call the query handler
    const replyText = await handleIncomingQuery(text, tenantId, msg.key.remoteJid!);

    if (replyText) {
      await sock.sendMessage(msg.key.remoteJid!, { text: replyText });
    }
  });
};

export const stopWhatsAppBot = async (tenantId: string) => {
  const sock = activeSockets[tenantId];
  if (sock) {
    intentionalStop[tenantId] = true;
    sock.ws.close();
    delete activeSockets[tenantId];
    delete activeQRs[tenantId];
    connectionStatuses[tenantId] = 'disconnected';
  }
};
