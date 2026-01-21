import admin from 'firebase-admin';

let app: admin.app.App | null = null;

export function getServiceAccount(): admin.ServiceAccount | null {
  const json = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!json) return null;
  try {
    return JSON.parse(json) as admin.ServiceAccount;
  } catch {
    try {
      // maybe base64 encoded
      const decoded = Buffer.from(json, 'base64').toString('utf8');
      return JSON.parse(decoded) as admin.ServiceAccount;
    } catch {
      console.error('Failed to parse FIREBASE_SERVICE_ACCOUNT');
      return null;
    }
  }
}

export function getAdmin(): admin.app.App {
  if (app) return app;
  
  // Check if already initialized (hot reload in dev)
  const apps = admin.apps;
  if (apps && apps.length > 0) {
    app = apps[0];
    return app as admin.app.App;
  }
  
  const svc = getServiceAccount();
  if (!svc) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT not configured');
  }
  
  try {
    app = admin.initializeApp({ credential: admin.credential.cert(svc) });
    console.log('✅ Firebase Admin initialized in getAdmin()');
    return app;
  } catch (err) {
    console.error('❌ Failed to initialize Firebase Admin:', err);
    throw err;
  }
}


import { NextRequest } from 'next/server';

// Verify Firebase ID token from Authorization header and return user info
export async function getAuthUser(req: NextRequest): Promise<admin.auth.DecodedIdToken | null> {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const idToken = authHeader.split('Bearer ')[1];
    if (!idToken) return null;
    const adminApp = getAdmin();
    const decoded = await adminApp.auth().verifyIdToken(idToken);
    return decoded;
  } catch (err) {
    console.error('Failed to verify Firebase ID token:', err);
    return null;
  }
}

export default getAdmin;
