import { initializeApp } from 'firebase/app';
import { initializeFirestore } from 'firebase/firestore';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from 'firebase/auth';
import appletConfig from '../../firebase-applet-config.json';

// Use config from firebase-applet-config.json, with fallback to sample credentials if they are placeholders
const isPlaceholder = !appletConfig.projectId || appletConfig.projectId.includes('remixed');

const firebaseConfig = isPlaceholder ? {
  apiKey: "AIzaSyDyyUEGwppRdyxr-60liT-bwJW6VOkegZs",
  authDomain: "sample-firebase-ai-app-f0370.firebaseapp.com",
  projectId: "sample-firebase-ai-app-f0370",
  storageBucket: "sample-firebase-ai-app-f0370.firebasestorage.app",
  messagingSenderId: "78879187370",
  appId: "1:78879187370:web:6ccdceeb35cf2b45b90bd3"
} : {
  apiKey: appletConfig.apiKey,
  authDomain: appletConfig.authDomain,
  projectId: appletConfig.projectId,
  storageBucket: appletConfig.storageBucket,
  messagingSenderId: appletConfig.messagingSenderId,
  appId: appletConfig.appId
};

const databaseId = isPlaceholder 
  ? "ai-studio-9d0c36ca-027e-4d8b-9bf6-b3cbe037ba09" 
  : (appletConfig.firestoreDatabaseId || "(default)");

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore with long polling settings for reliable connectivity in container and sandbox environments
const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  experimentalAutoDetectLongPolling: true
}, databaseId);

// Initialize Auth
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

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
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export { 
  app, 
  db, 
  auth, 
  googleProvider, 
  signInWithPopup, 
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
};

