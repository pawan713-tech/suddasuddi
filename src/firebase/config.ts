import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut, 
  onAuthStateChanged as firebaseOnAuthStateChanged,
  type Auth,
  type User
} from 'firebase/auth';

/**
 * Firebase Client Configuration for suddasuddi project
 */
export interface FirebaseConfigParams {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  measurementId?: string;
}

const apiKey = (import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBwAzfAWORnAl0WZTAky7W1-I0YyEwi3S0').trim();
const authDomain = (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'suddasuddi.firebaseapp.com').trim();
const projectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID || 'suddasuddi').trim();
const storageBucket = (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'suddasuddi.firebasestorage.app').trim();
const messagingSenderId = (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '749350838019').trim();
const appId = (import.meta.env.VITE_FIREBASE_APP_ID || '1:749350838019:web:c37a53c8f5abe9bd8a5336').trim();
const measurementId = 'G-DMBEK1JHVC';

export const firebaseConfig: FirebaseConfigParams = {
  apiKey,
  authDomain,
  projectId,
  storageBucket,
  messagingSenderId,
  appId,
  measurementId
};

/**
 * Checks if valid Firebase configuration credentials exist.
 */
export function isFirebaseConfigured(): boolean {
  return Boolean(
    apiKey && 
    projectId && 
    !apiKey.includes('PLACEHOLDER') && 
    !projectId.includes('YOUR_PROJECT_ID')
  );
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

if (isFirebaseConfigured()) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    auth = getAuth(app);
  } catch (err) {
    console.error('Firebase initialization error:', err);
  }
}

export { app, auth };

export interface AuthUser {
  uid: string;
  email: string;
}

/**
 * Sign in using Firebase Authentication
 */
export async function loginWithEmailPassword(email: string, pass: string): Promise<AuthUser> {
  if (!isFirebaseConfigured() || !auth) {
    throw new Error('Firebase configuration उपलब्ध छैन। Environment variables (VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID आदि) जाँच गर्नुहोस्।');
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), pass);
    return {
      uid: cred.user.uid,
      email: cred.user.email || email.trim()
    };
  } catch (firebaseErr: any) {
    let message = "लगइन असफल भयो। कृपया आफ्नो इमेल र पासवर्ड जाँच गर्नुहोस्।";
    const code = firebaseErr?.code;
    if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
      message = "इमेल वा पासवर्ड मिलेन। कृपया सही विवरण प्रविष्ट गर्नुहोस्।";
    } else if (code === 'auth/invalid-email') {
      message = "इमेल ठेगाना अमान्य छ।";
    } else if (code === 'auth/user-disabled') {
      message = "यो प्रयोगकर्ता खाता निष्क्रिय गरिएको छ।";
    } else if (code === 'auth/too-many-requests') {
      message = "धेरै पटक गलत प्रयास भयो। केही समयपछि पुनः प्रयास गर्नुहोस्।";
    } else if (code === 'auth/network-request-failed') {
      message = "नेटवर्क सम्पर्क हुन सकेन। कृपया इन्टरनेट कनेक्सन जाँच गर्नुहोस्।";
    } else if (code === 'auth/operation-not-allowed') {
      message = "Firebase Console मा Email/Password प्रदायक सक्रिय गरिएको छैन। कृपया Firebase Console मा Authentication > Sign-in method मा Email/Password enable गर्नुहोस्।";
    } else if (firebaseErr?.message) {
      message = `${message} (${firebaseErr.message})`;
    }
    throw new Error(message);
  }
}

/**
 * Register a new user in Firebase Authentication
 */
export async function registerWithEmailPassword(email: string, pass: string): Promise<AuthUser> {
  if (!isFirebaseConfigured() || !auth) {
    throw new Error('Firebase configuration उपलब्ध छैन। Environment variables (VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID आदि) जाँच गर्नुहोस्।');
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
    return {
      uid: cred.user.uid,
      email: cred.user.email || email.trim()
    };
  } catch (firebaseErr: any) {
    let message = "खाता दर्ता असफल भयो।";
    const code = firebaseErr?.code;
    if (code === 'auth/email-already-in-use') {
      message = "यो इमेल पहिले नै दर्ता भइसकेको छ। कृपया सिधै लगइन गर्नुहोस्।";
    } else if (code === 'auth/weak-password') {
      message = "पासवर्ड कमजोर छ। कम्तीमा ६ अक्षरको बलियो पासवर्ड राख्नुहोस्।";
    } else if (code === 'auth/invalid-email') {
      message = "अमान्य इमेल ठेगाना।";
    } else if (code === 'auth/operation-not-allowed') {
      message = "Firebase Console मा Email/Password प्रदायक सक्रिय गरिएको छैन। कृपया Firebase Console मा Authentication > Sign-in method मा Email/Password enable गर्नुहोस्।";
    } else if (firebaseErr?.message) {
      message = `${message} (${firebaseErr.message})`;
    }
    throw new Error(message);
  }
}

/**
 * Logout current user
 */
export async function logoutUser(): Promise<void> {
  if (auth) {
    try {
      await firebaseSignOut(auth);
    } catch (e) {
      console.error('Firebase SignOut error:', e);
    }
  }
}

/**
 * Listen for real-time Firebase Auth state changes
 */
export function subscribeToAuthState(callback: (user: AuthUser | null) => void): () => void {
  if (!isFirebaseConfigured() || !auth) {
    callback(null);
    return () => {};
  }

  return firebaseOnAuthStateChanged(auth, (fbUser: User | null) => {
    if (fbUser) {
      callback({
        uid: fbUser.uid,
        email: fbUser.email || ''
      });
    } else {
      callback(null);
    }
  });
}

