import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  type Auth,
} from 'firebase/auth';

function cleanEnv(value: string | undefined): string {
  const trimmed = (value || '').trim();
  if (!trimmed || trimmed.startsWith('MY_VITE_FIREBASE_')) return '';
  return trimmed;
}

const firebaseConfig = {
  apiKey: cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain: cleanEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId: cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket: cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: cleanEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID),
  ...(cleanEnv(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID)
    ? { measurementId: cleanEnv(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID) }
    : {}),
};

const REQUIRED_ENV_PAIRS: Array<[keyof typeof firebaseConfig, string]> = [
  ['apiKey', 'VITE_FIREBASE_API_KEY'],
  ['authDomain', 'VITE_FIREBASE_AUTH_DOMAIN'],
  ['projectId', 'VITE_FIREBASE_PROJECT_ID'],
  ['storageBucket', 'VITE_FIREBASE_STORAGE_BUCKET'],
  ['messagingSenderId', 'VITE_FIREBASE_MESSAGING_SENDER_ID'],
  ['appId', 'VITE_FIREBASE_APP_ID'],
];

export const missingFirebaseEnvVars: string[] = REQUIRED_ENV_PAIRS
  .filter(([key]) => !firebaseConfig[key])
  .map(([, envName]) => envName);

export const isFirebaseConfigured = missingFirebaseEnvVars.length === 0;

let firebaseApp: FirebaseApp | null = null;
let auth: Auth | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(firebaseApp);
  setPersistence(auth, browserLocalPersistence).catch(() => {
    // Fallback to default persistence if browser storage is restricted
  });
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { auth, firebaseApp, googleProvider };

export function getFirebaseAuthErrorMessage(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing authentication.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was superseded. Please click Continue with Google once.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Authentication. Add this hostname in Firebase Console → Authentication → Settings → Authorized domains.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with the same email using a different sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Google Authentication. Check your connection and retry.';
    case 'auth/invalid-api-key':
      return 'Firebase API key is invalid or missing. Check VITE_FIREBASE_API_KEY in your environment.';
    default:
      return err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
  }
}
