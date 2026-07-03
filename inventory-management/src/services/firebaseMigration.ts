import { collection, doc, writeBatch, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { AppState } from '../data/types';

export const migrateDataToFirebase = async () => {
  const isMigrated = localStorage.getItem('migratedToFirebase');
  if (isMigrated === 'true') {
    return false;
  }

  const savedState = localStorage.getItem('inventory-state');
  if (!savedState) {
    localStorage.setItem('migratedToFirebase', 'true');
    return false;
  }

  try {
    const parsedState: AppState = JSON.parse(savedState);
    const batch = writeBatch(db);

    // Check if Firebase is empty (just check products)
    const productsSnapshot = await getDocs(collection(db, 'products'));
    if (!productsSnapshot.empty) {
      localStorage.setItem('migratedToFirebase', 'true');
      return false; // Already has data
    }

    console.log("Starting migration to Firebase...");

    // Collections
    const collections = [
      'products', 'categories', 'sales', 'purchases', 'suppliers', 
      'customers', 'expenses', 'debts', 'damages', 'representatives', 'users'
    ];

    for (const collName of collections) {
      const items = (parsedState as any)[collName] || [];
      for (const item of items) {
        if (item.id) {
          const docRef = doc(db, collName, item.id);
          batch.set(docRef, item);
        }
      }
    }

    // Settings
    if (parsedState.settings) {
      batch.set(doc(db, 'system', 'settings'), parsedState.settings);
    }

    await batch.commit();
    console.log("Migration complete!");
    localStorage.setItem('migratedToFirebase', 'true');
    return true;

  } catch (error) {
    console.error("Migration failed:", error);
    return false;
  }
};
