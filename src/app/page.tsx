
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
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
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, sendPasswordResetEmail, RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { auth, db } from '@/lib/firebase/client';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Phone } from 'lucide-react';
import { doc, getDoc, setDoc, collection, query, where, getDocs, serverTimestamp } from 'firebase/firestore';
import { Dialog, DialogTrigger, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { getFunctions, httpsCallable, getApp } from 'firebase/functions';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';


export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isPhoneLoading, setIsPhoneLoading] = useState(false);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [isPhoneOtpOpen, setIsPhoneOtpOpen] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [otp, setOtp] = useState('');
  
  const [showAccountSelector, setShowAccountSelector] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedPassword, setSelectedPassword] = useState('');


  const setupRecaptcha = () => {
    if (typeof window !== 'undefined' && !window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
        'callback': (response: any) => {
          // reCAPTCHA solved, allow signInWithPhoneNumber.
        }
      });
    }
  }

 const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    const formData = new FormData(event.currentTarget);
    const identifier = formData.get('identifier') as string;
    const password = formData.get('password') as string;

    try {
        let emailToSignIn = '';

        if (identifier.includes('@')) {
            // Identifier is an email
            const usersRef = collection(db, "users");
            const q = query(usersRef, where("email", "==", identifier));
            const querySnapshot = await getDocs(q);

            if (querySnapshot.empty) {
                // No user found with this email, attempt direct login in case it's a primary auth email with no profile yet.
                 emailToSignIn = identifier;
                 await signInWithEmailAndPassword(auth, emailToSignIn, password);
            } else if (querySnapshot.size === 1) {
                // Single account found for this email
                emailToSignIn = identifier;
                await signInWithEmailAndPassword(auth, emailToSignIn, password);
            } else {
                // Multiple accounts found, show selector
                setAccounts(querySnapshot.docs.map(doc => doc.data()));
                setSelectedPassword(password);
                setShowAccountSelector(true);
                setIsLoading(false);
                return;
            }
        } else {
            // Identifier is a username
            const usernameDocRef = doc(db, 'usernames', identifier);
            const usernameDocSnap = await getDoc(usernameDocRef);

            if (!usernameDocSnap.exists()) {
                throw new Error("No user found with that username.");
            }

            const { uid } = usernameDocSnap.data();
            const userDocRef = doc(db, 'users', uid);
            const userDocSnap = await getDoc(userDocRef);

            if (!userDocSnap.exists()) {
                throw new Error("User profile not found.");
            }
            
            emailToSignIn = userDocSnap.data().email;
            await signInWithEmailAndPassword(auth, emailToSignIn, password);
        }
    } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Login Failed',
            description: error.message || 'Invalid credentials. Please try again.',
        });
    } finally {
        setIsLoading(false);
    }
  };
  
  const handleAccountSelect = async (email: string) => {
     setIsLoading(true);
     setShowAccountSelector(false);
     try {
        await signInWithEmailAndPassword(auth, email, selectedPassword);
     } catch (error: any) {
        toast({
            variant: 'destructive',
            title: 'Login Failed',
            description: 'Invalid password for the selected account.',
        });
     } finally {
        setIsLoading(false);
     }
  }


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
         const finalUsername = !usernameDocSnap.exists() ? username : `${username}_${user.uid.substring(0,3)}`;
         
         const userData = {
            uid: user.uid,
            username: finalUsername,
            fullName: user.displayName,
            email: user.email,
            profilePic: user.photoURL || `https://picsum.photos/seed/${user.uid}/80/80`,
            accountType: 'public',
            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp(),
            otpVerified: true,
            bio: '',
            followers: [],
            following: [],
            trips: [],
            preferences: [],
        };
        await setDoc(userDocRef, userData);
        const usernameDocRef = doc(db, 'usernames', finalUsername);
        await setDoc(usernameDocRef, { uid: user.uid });
      }
      // Redirect is handled by useAuth hook
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Google Sign-in Failed',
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
                lastLogin: serverTimestamp(),
                otpVerified: true,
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


  const handleForgotPassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    const formData = new FormData(event.currentTarget);
    const email = formData.get('email') as string;

    try {
      await sendPasswordResetEmail(auth, email);
      toast({
        title: 'Password Reset Email Sent',
        description: 'Check your inbox for instructions to reset your password.',
      });
      setIsForgotPasswordOpen(false);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen lg:grid lg:grid-cols-2 auth-bg text-white">
      <div id="recaptcha-container"></div>
      <div className="hidden lg:flex items-center justify-center">
        <Image
          src="https://picsum.photos/seed/login-page/1200/1800"
          alt="Travel background"
          width={1200}
          height={1800}
          className="h-full w-full object-cover"
          data-ai-hint="travel background"
        />
      </div>
      <div className="flex items-center justify-center py-12">
        <Card className="w-[400px] bg-white/10 border-white/20 backdrop-blur-sm text-white shadow-[0_0_25px_rgba(147,112,219,0.3)]">
          <CardHeader className="text-center">
            <div className="flex justify-center items-center gap-2 mb-4">
              <Logo className="h-8 w-8 text-primary" />
              <h1 className="text-3xl font-bold font-headline">Let'sTravel</h1>
            </div>
            <CardTitle className="text-2xl font-bold">Welcome Back</CardTitle>
            <CardDescription className="text-white/80">
              Sign in to continue your journey.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="identifier">Email or Username</Label>
                <Input
                  id="identifier"
                  name="identifier"
                  placeholder="traveler007 or m@example.com"
                  required
                  className="bg-white/10 border-white/20 rounded-md focus:shadow-[0_0_15px_rgba(147,112,219,0.5)] transition-shadow"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" name="password" type="password" required className="bg-white/10 border-white/20 rounded-md focus:shadow-[0_0_15px_rgba(147,112,219,0.5)] transition-shadow" />
              </div>
               <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                    <Checkbox id="remember-me" className="border-white/50 data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
                    <Label htmlFor="remember-me" className="text-sm font-normal text-white/80">Remember me</Label>
                </div>
                <Button
                    type="button"
                    variant="link"
                    className="p-0 h-auto text-sm text-white/80 hover:text-white"
                    onClick={() => setIsForgotPasswordOpen(true)}
                >
                    Forgot Password?
                </Button>
              </div>
              <Button type="submit" className="w-full bg-primary hover:bg-primary/80 rounded-md" disabled={isLoading || isGoogleLoading || isPhoneLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Login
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
                            <DialogTitle>Sign in with Phone</DialogTitle>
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
              Don&apos;t have an account?{' '}
              <Link href="/signup" className="underline text-accent hover:text-accent/80">
                Sign up
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={isForgotPasswordOpen} onOpenChange={setIsForgotPasswordOpen}>
        <DialogContent className="sm:max-w-md bg-gray-900 border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Forgot Password</DialogTitle>
            <DialogDescription>Enter your email to receive a password reset link.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <Input name="email" type="email" placeholder="m@example.com" required className="bg-white/10 border-white/20 rounded-md"/>
            <DialogFooter>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Send Reset Link
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <Dialog open={showAccountSelector} onOpenChange={setShowAccountSelector}>
        <DialogContent className="sm:max-w-md bg-gray-900 border-white/10 text-white">
            <DialogHeader>
                <DialogTitle>Select Account</DialogTitle>
                <DialogDescription>Multiple accounts are linked to this email. Which one would you like to use?</DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-4">
                {accounts.map(acc => (
                    <button key={acc.uid} onClick={() => handleAccountSelect(acc.email)} className="w-full text-left p-3 rounded-md hover:bg-white/10 flex items-center gap-3">
                        <Avatar>
                            <AvatarImage src={acc.profilePic} />
                            <AvatarFallback>{acc.username[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-bold">{acc.username}</p>
                            <p className="text-xs text-white/60">{acc.fullName}</p>
                        </div>
                    </button>
                ))}
            </div>
        </DialogContent>
      </Dialog>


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
                Verify & Login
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
