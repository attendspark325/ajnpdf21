/**
 * Google sign-in through Firebase Auth. Loaded only when needed (a visitor
 * opens Pricing or Account, or was signed in before), so free visitors never
 * download Firebase. Sign-in does not upload or read any PDF: files stay on
 * the device as before.
 */
import type { Auth, User } from 'firebase/auth';

export interface PremiumUser {
  uid: string;
  email: string | null;
  name: string | null;
  photoUrl: string | null;
}

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const authConfigured = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);

let authPromise: Promise<Auth> | null = null;

export function loadAuth(): Promise<Auth> {
  if (!authConfigured) return Promise.reject(new Error('Sign-in is not set up yet.'));
  authPromise ??= (async () => {
    const [{ initializeApp, getApps }, { getAuth, browserLocalPersistence, setPersistence }] = await Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
    ]);
    const app = getApps()[0] ?? initializeApp(config);
    const auth = getAuth(app);
    await setPersistence(auth, browserLocalPersistence);
    return auth;
  })();
  authPromise.catch(() => {
    authPromise = null;
  });
  return authPromise;
}

export const toPremiumUser = (user: User): PremiumUser => ({
  uid: user.uid,
  email: user.email,
  name: user.displayName,
  photoUrl: user.photoURL,
});

/** Popup first; browsers that block popups (some in-app browsers) fall back to a redirect. */
export async function signInWithGoogle(): Promise<void> {
  const auth = await loadAuth();
  const { GoogleAuthProvider, signInWithPopup, signInWithRedirect } = await import('firebase/auth');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
  } catch (error) {
    const code = (error as { code?: string }).code ?? '';
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider);
      return;
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
    throw error;
  }
}

export async function signOutUser(): Promise<void> {
  const auth = await loadAuth();
  const { signOut } = await import('firebase/auth');
  await signOut(auth);
}

export async function onUserChange(callback: (user: User | null) => void): Promise<() => void> {
  const auth = await loadAuth();
  const { onAuthStateChanged, getRedirectResult } = await import('firebase/auth');
  getRedirectResult(auth).catch(() => undefined);
  return onAuthStateChanged(auth, callback);
}
