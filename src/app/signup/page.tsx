
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/icons';
import { createUserWithEmailAndPassword, updateProfile, signInWithPopup, GoogleAuthProvider, RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult, sendEmailVerification } from 'firebase/auth';
import { auth, db } from '@/lib/firebase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Phone, Sparkles, Globe, Lock } from 'lucide-react';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { Dialog, DialogTrigger, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { FirestorePermissionError } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { suggestUsername } from '@/ai/flows/suggest-username';
import { useDebounce } from 'use-debounce';

export default function SignupPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isPhoneLoading, setIsPhoneLoading] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isPhoneOtpOpen, setIsPhoneOtpOpen] = useState(false);
  const [otp, setOtp] = useState('');

  const [username, setUsername] = useState('');
  const [debouncedUsername] = useDebounce(username, 500);
  const [isUsernameAvailable, setIsUsernameAvailable] = useState<boolean | null>(null);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [suggestedUsernames, setSuggestedUsernames] = useState<string[]>([]);
  const [isSuggestingUsernames, setIsSuggestingUsernames] = useState(false);
  
  const [fullName, setFullName] = useState('');
  const [interests, setInterests] = useState('');


  const checkUsernameAvailability = useCallback(async (uname: string) => {
    if (uname.length < 4) {
      setIsUsernameAvailable(null);
      return;
    }
    setIsCheckingUsername(true);
    const usernameDocRef = doc(db, 'usernames', uname);
    const docSnap = await getDoc(usernameDocRef);
    setIsUsernameAvailable(!docSnap.exists());
    setIsCheckingUsername(false);
  }, []);

  useEffect(() => {
    const usernameRegex = /^[a-zA-Z][a-zA-Z0-9_]{3,14}$/;
    if (debouncedUsername) {
      if (!usernameRegex.test(debouncedUsername)) {
        setUsernameError('Invalid format. Use 4-15 letters, numbers, or underscores. Must start with a letter.');
        setIsUsernameAvailable(null);
      } else {
        setUsernameError(null);
        checkUsernameAvailability(debouncedUsername);
      }
    } else {
        setUsernameError(null);
        setIsUsernameAvailable(null);
    }
  }, [debouncedUsername, checkUsernameAvailability]);


  const setupRecaptcha = () => {
    if (typeof window !== 'undefined' && !window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
            'size': 'invisible',
            'callback': (response: any) => { /* reCAPTCHA solved */ }
        });
    }
  }
  
  const handleSuggestUsernames = async () => {
    if (!fullName) {
        toast({ variant: 'destructive', title: 'Full Name Required', description: 'Please enter your full name to get suggestions.' });
        return;
    }
    setIsSuggestingUsernames(true);
    setSuggestedUsernames([]);
    try {
        const result = await suggestUsername({ name: fullName, interests });
        // Check availability of suggested usernames
        const availabilityChecks = await Promise.all(
            result.usernames.map(async (uname) => {
                const usernameDocRef = doc(db, 'usernames', uname);
                const docSnap = await getDoc(usernameDocRef);
                return !docSnap.exists() ? uname : null;
            })
        );
        const availableNames = availabilityChecks.filter((name): name is string => name !== null);
        setSuggestedUsernames(availableNames.slice(0, 3)); // Show top 3 available

    } catch(e) {
        toast({ variant: 'destructive', title: 'AI Error', description: 'Could not suggest usernames at this time.' });
    } finally {
        setIsSuggestingUsernames(false);
    }
  }


  const handleSignup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    
    if (isUsernameAvailable === false || usernameError !== null) {
        toast({ variant: 'destructive', title: 'Signup Failed', description: 'Please choose an available and valid username.' });
        setIsLoading(false);
        return;
    }

    const formData = new FormData(event.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const confirmPassword = formData.get('confirm-password') as string;
    const newUsername = formData.get('username') as string;
    const newFullName = formData.get('fullName') as string;
    const accountType = formData.get('accountType') as string;

    if (password !== confirmPassword) {
      toast({ variant: 'destructive', title: 'Signup Failed', description: 'Passwords do not match.' });
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
        toast({ variant: 'destructive', title: 'Signup Failed', description: 'Password must be at least 6 characters long.'});
        setIsLoading(false);
        return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      await sendEmailVerification(user);

      await updateProfile(user, { displayName: newFullName });
      
      const userDocRef = doc(db, "users", user.uid);
      const usernameDocRef = doc(db, "usernames", newUsername);

      const userData = {
        uid: user.uid,
        username: newUsername,
        fullName: newFullName,
        email: user.email,
        profilePic: `https://picsum.photos/seed/${user.uid}/80/80`,
        accountType: accountType,
        createdAt: serverTimestamp(),
        bio: '',
        followers: [],
        following: [],
        trips: [],
        preferences: [],
      };

      await setDoc(userDocRef, userData);
      await setDoc(usernameDocRef, { uid: user.uid });

      toast({ title: "Verification Email Sent", description: "Please check your inbox to verify your email address."})
      // The redirect is now handled by the useAuth hook

    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Signup Failed', description: error.message });
      setIsLoading(false);
    }
  };

  // ... (handleGoogleLogin, handlePhoneLogin, handleOtpSubmit remain mostly the same but should also create the new user fields)
   const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      const userDocRef = doc(db, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists()) {
        const username = user.email?.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') || `user_${user.uid.substring(0, 5)}`;
        // Ensure this username is unique, or generate another
        const usernameDoc = await getDoc(doc(db, "usernames", username));
        const finalUsername = !usernameDoc.exists() ? username : `${username}_${user.uid.substring(0, 3)}`;

        const userData = {
            uid: user.uid,
            username: finalUsername,
            fullName: user.displayName,
            email: user.email,
            profilePic: user.photoURL || `https://picsum.photos/seed/${user.uid}/80/80`,
            accountType: 'public', // Default for social logins
            createdAt: serverTimestamp(),
            bio: '',
            followers: [],
            following: [],
            trips: [],
            preferences: [],
        };
        await setDoc(userDocRef, userData);
        await setDoc(doc(db, "usernames", finalUsername), { uid: user.uid });
      }
      // Redirect is handled by useAuth hook
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Google Sign-up Failed',
        description: error.message,
      });
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handlePhoneLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsPhoneLoading(true);
    const formData = new FormData(event.currentTarget);
    const phoneNumber = formData.get('phone') as string;
    
    setupRecaptcha();
    const appVerifier = window.recaptchaVerifier;

    try {
      const confirmation = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
      setConfirmationResult(confirmation);
      setIsPhoneOtpOpen(true);
    } catch(error: any) {
       toast({
        variant: 'destructive',
        title: 'SMS Not Sent',
        description: error.message,
      });
    } finally {
        setIsPhoneLoading(false);
    }
  }

  const handleOtpSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!confirmationResult) return;
    setIsLoading(true);

    try {
        const result = await confirmationResult.confirm(otp);
        const user = result.user;

        const userDocRef = doc(db, 'users', user.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (!userDocSnap.exists()) {
             const username = `user_${user.uid.substring(0, 5)}`;
             const userData = {
                uid: user.uid,
                username: username,
                fullName: `User ${user.uid.substring(0,5)}`,
                email: user.email, // Can be null
                profilePic: `https://picsum.photos/seed/${user.uid}/80/80`,
                accountType: 'public',
                createdAt: serverTimestamp(),
                bio: '',
                followers: [],
                following: [],
                trips: [],
                preferences: [],
            };
            await setDoc(userDocRef, userData);
            await setDoc(doc(db, "usernames", username), { uid: user.uid });
        }
        // Redirect handled by useAuth hook
    } catch(error: any) {
        toast({
            variant: 'destructive',
            title: 'OTP Verification Failed',
            description: 'The OTP you entered is incorrect. Please try again.',
        });
    } finally {
        setIsLoading(false);
    }
  }


  return (
    <div className="w-full min-h-screen lg:grid lg:grid-cols-2 auth-bg text-white">
      <div id="recaptcha-container"></div>
      <div className="flex items-center justify-center py-12">
        <Card className="w-full max-w-md bg-white/10 border-white/20 backdrop-blur-sm text-white">
          <CardHeader className="text-center">
            <div className="flex justify-center items-center gap-2 mb-4">
               <Logo className="h-8 w-8 text-primary" />
              <h1 className="text-3xl font-bold font-headline">Let'sTravel</h1>
            </div>
            <CardTitle className="text-2xl font-bold">Create an Account</CardTitle>
            <CardDescription className="text-white/80">
              Enter your information to get started.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignup} className="grid gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input id="fullName" name="fullName" placeholder="Sofia Davis" required className="bg-white/10 border-white/20 rounded-md focus:shadow-[0_0_15px_rgba(147,112,219,0.5)] transition-shadow" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="username">Username</Label>
                    <div className="relative">
                        <Input id="username" name="username" placeholder="sofiadavis" required className="bg-white/10 border-white/20 rounded-md focus:shadow-[0_0_15px_rgba(147,112,219,0.5)] transition-shadow" value={username} onChange={(e) => setUsername(e.target.value)} minLength={4} maxLength={15} />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs">
                            {isCheckingUsername ? <Loader2 className="h-4 w-4 animate-spin" /> : 
                             isUsernameAvailable === true ? <span className="text-green-400">✅</span> : 
                             isUsernameAvailable === false ? <span className="text-red-400">❌</span> : null}
                        </div>
                    </div>
                     {usernameError && <p className="text-xs text-red-400 mt-1">{usernameError}</p>}
                    {isUsernameAvailable === false && <p className="text-xs text-red-400 mt-1">Username already taken.</p>}
                </div>
              </div>
              <div className="grid gap-2">
                <Label>AI Username Suggestions</Label>
                <div className='space-y-2'>
                    <Input id="interests" name="interests" placeholder="Your interests, e.g. hiking, coding" className="bg-white/10 border-white/20 rounded-md focus:shadow-[0_0_15px_rgba(147,112,219,0.5)] transition-shadow" value={interests} onChange={(e) => setInterests(e.target.value)} />
                    <Button type="button" variant="outline" className="w-full bg-transparent text-accent border-accent" onClick={handleSuggestUsernames} disabled={isSuggestingUsernames}>
                        {isSuggestingUsernames ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                        Suggest Usernames
                    </Button>
                    {suggestedUsernames.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2">
                            {suggestedUsernames.map(name => (
                                <Button key={name} size="sm" variant="secondary" onClick={() => setUsername(name)}>{name}</Button>
                            ))}
                        </div>
                    )}
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="m@example.com" required className="bg-white/10 border-white/20 rounded-md focus:shadow-[0_0_15px_rgba(147,112,219,0.5)] transition-shadow" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="password">Password</Label>
                    <Input id="password" name="password" type="password" required className="bg-white/10 border-white/20 rounded-md focus:shadow-[0_0_15px_rgba(147,112,219,0.5)] transition-shadow" />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="confirm-password">Confirm Password</Label>
                    <Input id="confirm-password" name="confirm-password" type="password" required className="bg-white/10 border-white/20 rounded-md focus:shadow-[0_0_15px_rgba(147,112,219,0.5)] transition-shadow" />
                </div>
              </div>
               <div className="grid gap-2">
                <Label>Account Type</Label>
                <RadioGroup name="accountType" defaultValue="public" className="grid grid-cols-2 gap-4">
                    <Label htmlFor="public" className="flex flex-col items-center justify-center rounded-md border-2 border-white/20 bg-transparent p-4 hover:bg-white/10 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-white/10 cursor-pointer">
                        <RadioGroupItem value="public" id="public" className="sr-only" />
                        <Globe className="mb-3 h-6 w-6" />
                        Public
                    </Label>
                     <Label htmlFor="private" className="flex flex-col items-center justify-center rounded-md border-2 border-white/20 bg-transparent p-4 hover:bg-white/10 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-white/10 cursor-pointer">
                        <RadioGroupItem value="private" id="private" className="sr-only" />
                        <Lock className="mb-3 h-6 w-6" />
                        Private
                    </Label>
                </RadioGroup>
               </div>
              <Button type="submit" className="w-full bg-primary hover:bg-primary/80 rounded-md animate-pulse" disabled={isLoading || isGoogleLoading || isPhoneLoading || isUsernameAvailable === false}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create account
              </Button>
            </form>
             <div className="my-4 flex items-center">
                <div className="flex-grow border-t border-white/20"></div>
                <span className="flex-shrink mx-4 text-white/60 text-sm">OR</span>
                <div className="flex-grow border-t border-white/20"></div>
            </div>
             <div className="grid grid-cols-2 gap-4">
                <Button variant="outline" className="w-full bg-transparent border-white/30 hover:bg-white/20 rounded-md" type="button" onClick={handleGoogleLogin} disabled={isLoading || isGoogleLoading || isPhoneLoading}>
                  {isGoogleLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 381.5 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 126 21.5 173.5 58.5l-65.2 65.2c-21.5-20.5-52.4-32.5-88.3-32.5-68.5 0-124.2 55.7-124.2 124.2s55.7 124.2 124.2 124.2c76.3 0 102.7-56.5 106-82.5H248v-65.5h239.2c1.2 12.8 2.8 25.5 2.8 38.5z"></path></svg>
                    )}
                  Google
                </Button>
                 <Dialog>
                    <DialogTrigger asChild>
                         <Button variant="outline" className="w-full bg-transparent border-white/30 hover:bg-white/20 rounded-md" disabled={isLoading || isGoogleLoading || isPhoneLoading}>
                            <Phone className="mr-2 h-4 w-4" /> Phone
                         </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md bg-gray-900 border-white/10 text-white">
                        <DialogHeader>
                            <DialogTitle>Sign up with Phone</DialogTitle>
                            <DialogDescription>Enter your phone number to receive a verification code.</DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handlePhoneLogin} className="space-y-4">
                            <Input name="phone" placeholder="e.g. +1 555-555-5555" required className="bg-white/10 border-white/20 rounded-md"/>
                             <Button type="submit" className="w-full" disabled={isPhoneLoading}>
                                {isPhoneLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Send Code
                             </Button>
                        </form>
                    </DialogContent>
                 </Dialog>
            </div>
            <div className="mt-4 text-center text-sm">
              Already have an account?{' '}
              <Link href="/" className="underline text-accent hover:text-accent/80">
                Login
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
       <div className="hidden lg:flex items-center justify-center">
        <Image
          src="https://picsum.photos/seed/signup-page/1200/1800"
          alt="Travel background"
          width={1200}
          height={1800}
          className="h-full w-full object-cover"
          data-ai-hint="exotic beach"
        />
      </div>
      <Dialog open={isPhoneOtpOpen} onOpenChange={setIsPhoneOtpOpen}>
        <DialogContent className="sm:max-w-md bg-gray-900 border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Enter Verification Code</DialogTitle>
            <DialogDescription>A 6-digit code was sent to your phone.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            <Input 
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456" 
                required 
                className="bg-white/10 border-white/20 rounded-md text-center text-lg tracking-[1em]"/>
            <DialogFooter>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Verify & Sign Up
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// This is required for Firebase Phone Auth
declare global {
  interface Window {
    recaptchaVerifier: RecaptchaVerifier;
  }
}

    