
// src/lib/firebase/client.ts
import {initializeApp, getApp, getApps} from 'firebase/app';
import {getAuth} from 'firebase/auth';
import { getFirestore, initializeFirestore, enableIndexedDbPersistence } from 'firebase/firestore';

const firebaseConfig = {
  projectId: 'studio-6965978394-53c2e',
  appId: '1:286402622034:web:ada03682b05d5e4b73258b',
  storageBucket: 'studio-6965978394-53c2e.firebasestorage.app',
  apiKey: 'AIzaSyDCmJEPyuFaOL1SJTDWy57hS6mbtKF-Jo8',
  authDomain: 'studio-6965978394-53c2e.firebaseapp.com',
  measurementId: '',
  messagingSenderId: '286402622034',
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = initializeFirestore(app, {});

try {
  enableIndexedDbPersistence(db);
} catch (error: any) {
    if (error.code == 'failed-precondition') {
        console.warn(
            'Multiple tabs open, persistence can only be enabled in one tab at a a time.'
        );
    } else if (error.code == 'unimplemented') {
        console.warn(
            'The current browser does not support all of the features required to enable persistence.'
        );
    }
}


export {app, auth, db};
