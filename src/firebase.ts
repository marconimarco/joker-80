import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, type User } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const AUTHORIZED_GOOGLE_EMAILS = ['mrcmrcn@gmail.com'] as const;

export function isAuthorizedGoogleEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (AUTHORIZED_GOOGLE_EMAILS as readonly string[]).includes(normalized);
}

export async function signInWithGoogle(): Promise<User> {
  googleProvider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, googleProvider);
  if (!cred.user.emailVerified || !isAuthorizedGoogleEmail(cred.user.email)) {
    await signOut(auth).catch(() => {});
    throw new Error(
      'Account Google non autorizzato. Puoi accedere selezionando il profilo in alto e inserendo la password di accesso.'
    );
  }
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function getFirebaseIdToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user || !user.uid || !user.emailVerified || !isAuthorizedGoogleEmail(user.email)) {
    return null;
  }
  return user.getIdToken();
}
