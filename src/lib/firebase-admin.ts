import type { Auth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

let cachedAuth: Auth | null = null;

async function getAdminAuth(): Promise<Auth> {
  if (cachedAuth) return cachedAuth;
  const [{ initializeApp, getApps, getApp }, { getAuth }] = await Promise.all([
    import('firebase-admin/app'),
    import('firebase-admin/auth'),
  ]);
  const adminApp = getApps().length
    ? getApp()
    : initializeApp({
        projectId: firebaseConfig.projectId,
      });
  cachedAuth = getAuth(adminApp);
  return cachedAuth;
}

export const adminAuth = {
  async verifyIdToken(idToken: string, checkRevoked?: boolean) {
    const auth = await getAdminAuth();
    return auth.verifyIdToken(idToken, checkRevoked);
  },
};
