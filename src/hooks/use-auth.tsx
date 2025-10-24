
// src/hooks/use-auth.tsx
'use client';

import {createContext, useContext, useEffect, useState} from 'react';
import type {User} from 'firebase/auth';
import {onAuthStateChanged} from 'firebase/auth';
import {auth, db} from '@/lib/firebase/client';
import {Loader2} from 'lucide-react';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';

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
      if (user) {
        // Use onSnapshot to listen for real-time profile updates
        const userDocRef = doc(db, 'users', user.uid);
        onSnapshot(userDocRef, (doc) => {
            // This will update the user state in real-time
            // but for auth purposes, we just need to set the initial user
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
