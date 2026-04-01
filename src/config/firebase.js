import admin from 'firebase-admin';
import path from 'path';
import { existsSync, readFileSync } from 'fs';

export let isFirebaseReady = false;

if (!admin.apps.length) {
  try {
    const serviceAccountPath = path.join(process.cwd(), 'serviceAccount.json');

    if (existsSync(serviceAccountPath)) {
      const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf-8'));
      admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
      console.log('✅ Firebase Admin initialized via serviceAccount.json');
      isFirebaseReady = true;
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
      admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
      console.log('✅ Firebase Admin initialized via FIREBASE_SERVICE_ACCOUNT_JSON env var');
      isFirebaseReady = true;
    } else {
      console.error(`
❌ [FIREBASE ADMIN] No credentials found!
   (A) Place 'serviceAccount.json' at the project root, OR
   (B) Set FIREBASE_SERVICE_ACCOUNT_JSON in your .env file.
   Download from: Firebase Console → Project Settings → Service Accounts → Generate new private key
      `);
    }
  } catch (error) {
    console.error('❌ Firebase Admin initialization error:', error.message);
  }
}

export default admin;
