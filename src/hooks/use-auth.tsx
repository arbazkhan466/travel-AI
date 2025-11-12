
'use client';

import {createContext, useContext, useEffect, useState} from 'react';
import type {User} from 'firebase/auth';
import {onAuthStateChanged} from 'firebase/auth';
import {auth, db} from '@/lib/firebase/client';
import {Loader2} from 'lucide-react';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { useRouter } from 'next/navigation';

interface UserProfile {
    accountType?: 'public' | 'private';
    // Add other profile fields if needed for redirection logic
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  profile: UserProfile | null;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  profile: null,
});

export const AuthProvider = ({children}: {children: React.ReactNode}) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setIsLoading(true);
      if (user) {
        setUser(user);
        const userDocRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(userDocRef);
        if (docSnap.exists()) {
            const userProfile = docSnap.data() as UserProfile;
            setProfile(userProfile);
            // Update last login
            await updateDoc(userDocRef, { lastLogin: serverTimestamp() });
            // Redirect based on account type
            if (userProfile.accountType === 'public') {
                router.push('/explore');
            } else {
                router.push('/trips');
            }
        } else {
            // This might be a new user, wait for signup to create doc.
            // Or handle a default state.
            setProfile(null);
        }
      } else {
        setUser(null);
        setProfile(null);
        router.push('/');
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gradient-to-br from-[#0f2027] via-[#203a43] to-[#2c5364]">
        <Loader2 className="h-10 w-10 animate-spin text-white" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{user, isLoading, profile}}>{children}</AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
