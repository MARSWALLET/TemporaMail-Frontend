'use client';

import { getAnalytics, isSupported } from 'firebase/analytics';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() ||
    'AIzaSyBfomRcaPYdTFsDlDo6Gu5rHAVXuNlScgo',
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() ||
    'active-area-452016-t0.firebaseapp.com',
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || 'active-area-452016-t0',
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() ||
    'active-area-452016-t0.firebasestorage.app',
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || '859725422276',
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() ||
    '1:859725422276:web:fde5f0e18867faaddcb391',
  measurementId:
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID?.trim() || 'G-W7GGK3KPDN',
};

let analyticsInitialized = false;

export function getFirebaseApp(): FirebaseApp {
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  if (typeof window !== 'undefined' && !analyticsInitialized) {
    analyticsInitialized = true;
    void isSupported()
      .then((supported) => {
        if (supported) getAnalytics(app);
      })
      .catch(() => {
        // Ignore analytics initialization errors in restricted browsers
      });
  }
  return app;
}

export function getFirebaseAuth(): Auth {
  return getAuth(getFirebaseApp());
}

export interface FirebaseAuthResult {
  readonly idToken: string;
  readonly user: User;
}

export async function signInWithFirebaseEmail(
  email: string,
  password: string,
): Promise<FirebaseAuthResult> {
  const auth = getFirebaseAuth();
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const idToken = await credential.user.getIdToken(true);
  return { idToken, user: credential.user };
}

export async function signUpWithFirebaseEmail(
  email: string,
  password: string,
): Promise<FirebaseAuthResult> {
  const auth = getFirebaseAuth();
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  void sendEmailVerification(credential.user).catch(() => {
    // Non-blocking verification email
  });
  const idToken = await credential.user.getIdToken(true);
  return { idToken, user: credential.user };
}

export async function signInWithFirebaseGoogle(): Promise<FirebaseAuthResult> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(auth, provider);
  const idToken = await credential.user.getIdToken(true);
  return { idToken, user: credential.user };
}

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutFirebase(): Promise<void> {
  try {
    const auth = getFirebaseAuth();
    await signOut(auth);
  } catch {
    // Ignore client sign-out errors
  }
}

export function formatFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please choose a stronger password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Authentication settings.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in your Firebase project.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}
