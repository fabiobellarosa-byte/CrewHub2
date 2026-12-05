import { getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const BOOTSTRAP_ADMIN_EMAIL = 'fabio.bellarosa@rtc-spa.it';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.languageCode = 'it';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (client is offline).');
      return false;
    }
    // Permission denied or missing doc still confirms server reachability
    return true;
  }
}

void testConnection();

export async function loginWithEmail(email: string, pw: string): Promise<User> {
  const res = await signInWithEmailAndPassword(auth, email.trim(), pw);
  return res.user;
}

export interface RegistrationResult {
  user: User;
  verificationSent: boolean;
  verificationError?: unknown;
}

export async function registerWithEmail(
  email: string,
  pw: string,
  displayName?: string
): Promise<RegistrationResult> {
  const res = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), pw);
  if (displayName && displayName.trim()) {
    await updateProfile(res.user, { displayName: displayName.trim() });
  }
  let verificationSent = false;
  let verificationError: unknown;
  try {
    await sendEmailVerification(res.user);
    verificationSent = true;
  } catch (e) {
    verificationError = e;
  }
  return { user: res.user, verificationSent, verificationError };
}

export async function resendVerificationEmail(u: User): Promise<boolean> {
  await reload(u);
  const current = auth.currentUser || u;
  if (current.emailVerified) {
    await current.getIdToken(true);
    return true;
  }
  await sendEmailVerification(current);
  return false;
}

export async function reloadAuthUser(u: User): Promise<User> {
  await reload(u);
  const current = auth.currentUser || u;
  if (current.emailVerified) {
    await current.getIdToken(true);
  }
  return current;
}

/**
 * Provisions a new Firebase Auth email/password account on a secondary FirebaseApp
 * instance so the currently logged-in Admin remains authenticated.
 */
export async function provisionFirebaseUser(
  email: string,
  pw: string,
  displayName?: string
): Promise<{ uid: string; email: string; verificationSent: boolean; verificationError?: unknown }> {
  const secApp =
    getApps().find((a) => a.name === 'provisioner') || initializeApp(firebaseConfig, 'provisioner');
  const secAuth = getAuth(secApp);
  secAuth.languageCode = 'it';
  try {
    const cred = await createUserWithEmailAndPassword(secAuth, email.trim().toLowerCase(), pw);
    if (displayName && displayName.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
    let verificationSent = false;
    let verificationError: unknown;
    try {
      await sendEmailVerification(cred.user);
      verificationSent = true;
    } catch (e) {
      verificationError = e;
    }
    return {
      uid: cred.user.uid,
      email: (cred.user.email || email).trim().toLowerCase(),
      verificationSent,
      verificationError,
    };
  } finally {
    await signOut(secAuth).catch(() => {});
  }
}

export async function sendResetEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logoutFirebase(): Promise<void> {
  await signOut(auth);
}

export function watchAuth(cb: (u: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, cb);
}

export async function checkIsAdmin(u: User): Promise<boolean> {
  const em = (u.email || '').toLowerCase();
  if (!u.emailVerified || !em) return false;
  if (em === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', u.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export {
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  type Unsubscribe,
  type User,
};

