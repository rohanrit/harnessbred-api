import admin from 'firebase-admin';
import dotenv from 'dotenv';

dotenv.config();

const firebaseConfig = {
    type: process.env.VITE_FIREBASE_TYPE,
    project_id: process.env.VITE_FIREBASE_PROJECT_ID,
    private_key_id: process.env.VITE_FIREBASE_PRIVATE_KEY_ID,
    private_key: process.env.VITE_FIREBASE_PRIVATE_KEY ? process.env.VITE_FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') : undefined,
    client_email: process.env.VITE_FIREBASE_CLIENT_EMAIL,
    client_id: process.env.VITE_FIREBASE_CLIENT_ID,
    auth_uri: process.env.VITE_FIREBASE_AUTH_URI,
    token_uri: process.env.VITE_FIREBASE_TOKEN_URL,
    auth_provider_x509_cert_url: process.env.VITE_FIREBASE_AUTH_PROVIDER_X509_CERT_URL,
    client_x509_cert_url: process.env.VITE_FIREBASE_CLIENT_X509_CERT_URL,
    universe_domain: process.env.VITE_FIREBASE_UNIVERSE_DOMAIN,
};

export let isFirebaseReady = false;

if (!firebaseConfig.private_key || !firebaseConfig.project_id) {
    console.error('❌ Firebase Admin SDK configuration is incomplete. Check your .env file.');
    if (!firebaseConfig.private_key) console.debug('Auth: Private key is missing in firebaseConfig');
} else {
    try {
        admin.initializeApp({
            credential: admin.credential.cert(firebaseConfig),
        });
        isFirebaseReady = true;
        console.log('✅ Firebase Admin SDK initialized successfully');
    } catch (error) {
        console.error('❌ Firebase Admin SDK initialization failed:', error.message);
        if (firebaseConfig.private_key) {
            console.debug(`Auth: Private key length = ${firebaseConfig.private_key.length}`);
            console.debug(`Auth: Private key starts with = ${firebaseConfig.private_key.substring(0, 30)}...`);
        }
    }
}

export default admin;
