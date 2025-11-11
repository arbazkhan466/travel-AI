
// src/hooks/use-auth.tsx
'use client';

import {createContext, useContext, useEffect, useState, useCallback} from 'react';
import type {User} from 'firebase/auth';
import {onAuthStateChanged} from 'firebase/auth';
import {auth, db} from '@/lib/firebase/client';
import {Loader2} from 'lucide-react';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


interface AuthContextType {
  user: User | null;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
});

export const AuthProvider = ({children}: {children: React.ReactNode}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setIsLoading(true);
      if (user) {
        const userDocRef = doc(db, 'users', user.uid);
        
        // Use onSnapshot to listen for real-time profile updates
        const unsubSnapshot = onSnapshot(userDocRef, async (docSnap) => {
            if (!docSnap.exists()) {
              // This is a fallback for users created before the signup flow was fixed
              // or for Google Sign-In users on their first login.
              const userData = {
                  id: user.uid, // Add this line
                  displayName: user.displayName,
                  email: user.email,
                  photoURL: user.photoURL,
                  createdAt: new Date().toISOString(),
              };
              setDoc(userDocRef, userData)
                .catch((serverError) => {
                    const permissionError = new FirestorePermissionError({
                      path: userDocRef.path,
                      operation: 'create',
                      requestResourceData: userData,
                    });
                    errorEmitter.emit('permission-error', permissionError);
                });
            }
        }, (error) => {
            console.error("Could not attach listener for user data:", error);
        });

      }
      setUser(user);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{user, isLoading}}>{children}</AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
