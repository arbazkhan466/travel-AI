
// src/hooks/use-auth.tsx
'use client';

import {createContext, useContext, useEffect, useState} from 'react';
import type {User} from 'firebase/auth';
import {onAuthStateChanged} from 'firebase/auth';
import {auth, db} from '@/lib/firebase/client';
import {Loader2} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';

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
        // Pre-emptively fetch user document to cache it for offline access.
        // This helps prevent "client is offline" errors for subsequent reads.
        try {
          const userDocRef = doc(db, 'users', user.uid);
          await getDoc(userDocRef);
        } catch (error) {
          // We can console.log here, but we don't want to block the UI
          // if this fails. The components themselves will handle fetch errors.
          console.warn("Could not pre-fetch user data for offline use:", error);
        }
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
