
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
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { Dialog, DialogTrigger, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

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

  const setupRecaptcha = () => {
    if (!window.recaptchaVerifier) {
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
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push('/plan');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: 'Invalid email or password. Please try again.',
      });
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      const userDocRef = doc(db, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists()) {
        await setDoc(userDocRef, {
            id: user.uid,
            uid: user.uid,
            username: user.displayName,
            email: user.email,
            profilePic: user.photoURL || `https://picsum.photos/seed/${user.uid}/80/80`,
            createdAt: new Date(),
            preferences: [],
            trips: [],
        });
      }
      router.push('/plan');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Google Sign-in Failed',
        description: error.message,
      });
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
            await setDoc(userDocRef, {
                id: user.uid,
                uid: user.uid,
                username: `User ${user.uid.substring(0, 5)}`,
                email: user.email, // Can be null
                profilePic: `https://picsum.photos/seed/${user.uid}/80/80`,
                createdAt: new Date(),
                preferences: [],
                trips: [],
            });
        }
        router.push('/plan');
    } catch(error: any) {
        toast({
            variant: 'destructive',
            title: 'OTP Verification Failed',
            description: 'The OTP you entered is incorrect. Please try again.',
        });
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
        <Card className="w-[400px] bg-white/10 border-white/20 backdrop-blur-sm text-white">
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
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="m@example.com"
                  required
                  className="bg-white/10 border-white/20 rounded-md"
                />
              </div>
              <div className="grid gap-2">
                <div className="flex items-center">
                  <Label htmlFor="password">Password</Label>
                  <Button
                    type="button"
                    variant="link"
                    className="ml-auto inline-block text-sm text-white/80 hover:text-white"
                    onClick={() => setIsForgotPasswordOpen(true)}
                  >
                    Forgot Password?
                  </Button>
                </div>
                <Input id="password" name="password" type="password" required className="bg-white/10 border-white/20 rounded-md" />
              </div>
              <Button type="submit" className="w-full bg-primary hover:bg-primary/80 rounded-md animate-pulse" disabled={isLoading || isGoogleLoading || isPhoneLoading}>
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
