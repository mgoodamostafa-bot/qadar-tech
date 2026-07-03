import { initializeApp, cert, getApps, type App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import * as dotenv from 'dotenv';
import path, { dirname } from 'path';
import { fileURLToPath } from 'url';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Default App (Central DB)
let centralApp: App;
export let centralDb: Firestore;

export const initFirebase = () => {
  if (getApps().length === 0) {
    // You must provide the service account key in the root of chatbot-server
    // Or load it from environment variables.
    try {
      const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || path.join(__dirname, '../serviceAccountKey.json');
      centralApp = initializeApp({
        credential: cert(serviceAccountPath)
      });
      centralDb = getFirestore(centralApp);
      console.log('Central Firebase Admin Initialized successfully.');
    } catch (error) {
      console.error('Error initializing Central Firebase Admin:', error);
    }
  }
};

/**
 * Helper to get a tenant's specific Firestore database
 * In a real SaaS, you might have separate projects or separate collections.
 * Assuming single project, multi-collection pattern (tenantId as root collection)
 * or separate DBs (if using multiple DBs).
 *
 * For now, we assume the bot needs to query the user's specific collection or config.
 */
export const getTenantDb = (tenantId: string) => {
  return centralDb; // Assuming the logic uses centralDb, or customize here.
};
