
// src/hooks/use-auth.tsx
'use client';

import {createContext, useContext, useEffect, useState} from 'react';
import type {User} from 'firebase/auth';
import {onAuthStateChanged} from 'firebase/auth';
import {auth, db} from '@/lib/firebase/client';
import {Loader2} from 'lucide-react';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';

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
        const userDocSnap = await getDoc(userDocRef);

        if (!userDocSnap.exists()) {
          // If the user doc doesn't exist, create it.
          // This is a fallback for users created before the signup flow was fixed.
          try {
            await setDoc(userDocRef, {
              displayName: user.displayName,
              email: user.email,
              photoURL: user.photoURL,
              createdAt: new Date().toISOString(),
            });
          } catch (error) {
            console.error("Failed to create user document on login:", error);
          }
        }
        
        // Use onSnapshot to listen for real-time profile updates
        const unsubSnapshot = onSnapshot(userDocRef, (doc) => {
            // This listener keeps the app's data fresh but we don't need to do anything here.
        }, (error) => {
            console.warn("Could not attach listener for user data:", error);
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
