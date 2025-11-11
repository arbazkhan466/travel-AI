
// src/hooks/use-auth.tsx
'use client';

import {createContext, useContext, useEffect, useState, useCallback} from 'react';
import type {User} from 'firebase/auth';
import {onAuthStateChanged} from 'firebase/auth';
import {auth, db} from '@/lib/firebase/client';
import {Loader2} from 'lucide-react';
import { doc, getDoc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';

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
              // This can happen for Google/Phone sign-ins on first login
              try {
                await setDoc(userDocRef, {
                    uid: user.uid,
                    username: user.displayName || `User ${user.uid.substring(0, 5)}`,
                    email: user.email,
                    profilePic: user.photoURL || `https://picsum.photos/seed/${user.uid}/80/80`,
                    createdAt: serverTimestamp(),
                    preferences: [],
                    trips: [],
                });
              } catch (error) {
                console.error("Error creating user document:", error);
              }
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
      <div className="flex h-screen w-full items-center justify-center bg-gradient-to-br from-[#0f2027] via-[#203a43] to-[#2c5364]">
        <Loader2 className="h-10 w-10 animate-spin text-white" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{user, isLoading}}>{children}</AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
