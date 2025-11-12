
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useCallback, useEffect } from 'react';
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
import { DatePicker } from '@/components/ui/date-picker';
import { Logo } from '@/components/icons';
import { Loader2, Mic, Users, DollarSign, Calendar, MapPin, Plane, Hotel, Sparkles, Phone, Lock, HelpCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { doc, setDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase/client';
import { signInWithEmailAndPassword, sendPasswordResetEmail, signInWithPopup, GoogleAuthProvider, RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { getFunctions, httpsCallable } from 'firebase/functions';


export default function DashboardPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isPhoneLoading, setIsPhoneLoading] = useState(false);

  // Login states
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Phone Auth states
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  
  const setupRecaptcha = useCallback(() => {
    if (typeof window !== 'undefined' && !window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          'size': 'invisible',
          'callback': () => { /* reCAPTCHA solved */ }
      });
    }
  }, []);

  useEffect(() => {
    setupRecaptcha();
  }, [setupRecaptcha]);


  async function handleQuickPlan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
        toast({
            variant: "destructive",
            title: "Please log in",
            description: "You need to be logged in to create an AI plan."
        });
        router.push("/");
        return;
    }
    setIsLoading(true);

    const formData = new FormData(event.currentTarget);
    const destination = formData.get('destination') as string;

    const planData = {
        id: `plan_${Date.now()}`,
        name: `AI-Generated Plan for ${destination}`,
        type: 'plan',
        status: 'Planned',
        bookingDate: new Date().toISOString(),
        details: {
            destination: destination,
            startDate: formData.get('startDate') as string,
            endDate: formData.get('endDate') as string,
            numberOfMembers: Number(formData.get('people')),
            budget: formData.get('budget') as string,
            plan: `This is a mock AI-generated plan for ${destination}. A real implementation would call a Genkit flow.`
        }
    };

    try {
      const planDocRef = doc(db, `users/${user.uid}/plans`, planData.id);
      await setDoc(planDocRef, planData);
      
      toast({
        title: "Plan Created!",
        description: `Your new trip plan for ${destination} is ready.`,
      });
      router.push(`/plan`);

    } catch (error) {
        console.error("Error creating plan:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not create your trip plan."
        });
        setIsLoading(false);
    }
  }

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    try {
        let emailToLogin = loginIdentifier;
        // Check if identifier is a username
        if (!loginIdentifier.includes('@')) {
            const functions = getFunctions(auth.app);
            const getUserEmail = httpsCallable(functions, 'getUserEmailByUsername');
            const result = await getUserEmail({ username: loginIdentifier });
            emailToLogin = (result.data as { email: string }).email;
        }

        await signInWithEmailAndPassword(auth, emailToLogin, loginPassword);
        // Redirect is handled by useAuth hook
    } catch (error: any) {
        toast({
            variant: "destructive",
            title: "Login Failed",
            description: error.message
        });
    } finally {
        setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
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

  const handlePhoneSignIn = async () => {
    setIsPhoneLoading(true);
    try {
        const appVerifier = window.recaptchaVerifier;
        const result = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
        setConfirmationResult(result);
        toast({ title: "OTP Sent", description: "Please check your phone for the verification code."});
    } catch (error: any) {
        toast({ variant: "destructive", title: "Phone Sign-in Failed", description: error.message });
        setIsPhoneLoading(false);
    }
  };
  
  const handleVerifyPhoneOtp = async () => {
    if (!confirmationResult) return;
    setIsPhoneLoading(true);
    try {
        await confirmationResult.confirm(phoneOtp);
        // Login successful, redirect is handled by useAuth
        setIsPhoneModalOpen(false);
    } catch (error: any) {
        toast({ variant: "destructive", title: "OTP Verification Failed", description: error.message });
    } finally {
        setIsPhoneLoading(false);
    }
  }


  const handleForgotPassword = async () => {
    const email = prompt("Please enter your email address to reset your password:");
    if (email) {
      try {
        await sendPasswordResetEmail(auth, email);
        toast({
          title: "Password Reset Email Sent",
          description: "Check your inbox for instructions to reset your password.",
        });
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Error",
          description: error.message,
        });
      }
    }
  };

  if (isAuthLoading || user) {
    return (
        <div className="flex items-center justify-center h-screen w-full home-bg">
            <Loader2 className="h-10 w-10 animate-spin text-white" />
        </div>
    )
  }

  return (
    <div className="w-full min-h-screen home-bg text-white">
        <div id="recaptcha-container"></div>
        <header className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10">
            <div className="flex items-center gap-2">
                <Logo className="h-8 w-8 text-white"/>
                <h1 className="text-xl font-bold font-headline">Let'sTravel</h1>
            </div>
        </header>
        
        {/* Main hero section */}
        <div className="container mx-auto flex flex-col items-center justify-center min-h-screen px-4 text-center relative z-0">
            <h1 className="text-5xl md:text-7xl font-bold font-headline tracking-tighter !leading-[1.1]">
            Plan — Book — Go.
            <br />
            Let <span className="text-primary">AI</span> build your perfect trip.
            </h1>
            <p className="max-w-2xl mt-4 text-lg text-white/70">
            Voice or text, AI will handle the rest — discover flights, hotels, and adventures in one place.
            </p>

            <Card className="w-full max-w-4xl mt-10 bg-white/10 border-white/20 backdrop-blur-sm text-white shadow-[0_0_25px_rgba(255,255,255,0.1)]">
                <CardContent className="p-4">
                    <form onSubmit={handleQuickPlan} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                        <div className="space-y-2 text-left">
                            <Label className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> Destination</Label>
                            <Input name="destination" placeholder="e.g. Paris, France" className="bg-white/10 border-white/20"/>
                        </div>
                        <div className="space-y-2 text-left">
                             <Label className="flex items-center gap-1.5"><Calendar className="h-4 w-4" /> Dates</Label>
                            <DatePicker name="startDate" />
                        </div>
                        <div className="space-y-2 text-left">
                             <Label className="flex items-center gap-1.5"><Users className="h-4 w-4" /> People</Label>
                            <Input name="people" type="number" defaultValue={2} className="bg-white/10 border-white/20"/>
                        </div>
                        <div className="space-y-2 text-left">
                            <Label className="flex items-center gap-1.5"><DollarSign className="h-4 w-4" /> Budget</Label>
                            <Input name="budget" placeholder="e.g. $2000" className="bg-white/10 border-white/20"/>
                        </div>
                        <Button type="submit" className="w-full h-10 bg-primary hover:bg-primary/80 lg:col-span-1" disabled={isLoading}>
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                            AI Plan It
                        </Button>
                    </form>
                </CardContent>
            </Card>
            <div className="mt-6 flex flex-wrap gap-4 justify-center">
                <Button variant="outline" className="bg-white/10 border-white/20 hover:bg-white/20"><Sparkles className="mr-2 h-4 w-4"/>Instant Itinerary</Button>
                <Button variant="outline" className="bg-white/10 border-white/20 hover:bg-white/20"><Plane className="mr-2 h-4 w-4"/>Compare Flights</Button>
                <Button variant="outline" className="bg-white/10 border-white/20 hover:bg-white/20"><Hotel className="mr-2 h-4 w-4"/>Nearby Attractions</Button>
            </div>
            
            <div className="absolute bottom-12 text-center w-full">
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="ghost" className="text-white/80 hover:text-white">Already have an account? Login</Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md bg-black/50 border-white/20 backdrop-blur-lg text-white">
                        <DialogHeader>
                            <DialogTitle className="text-2xl font-bold font-headline">Welcome Back</DialogTitle>
                            <DialogDescription className="text-white/70">Login to continue your journey.</DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleLogin} className="grid gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="login-identifier">Email or Username</Label>
                                <Input id="login-identifier" value={loginIdentifier} onChange={(e) => setLoginIdentifier(e.target.value)} placeholder="you@example.com" required className="bg-white/10 border-white/20 rounded-md"/>
                            </div>
                             <div className="grid gap-2">
                                <Label htmlFor="login-password">Password</Label>
                                <Input id="login-password" type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required className="bg-white/10 border-white/20 rounded-md"/>
                            </div>
                            <div className="flex items-center justify-between">
                                <button type="button" onClick={handleForgotPassword} className="text-xs underline text-white/70 hover:text-white">Forgot Password?</button>
                            </div>
                            <Button type="submit" className="w-full bg-primary hover:bg-primary/80" disabled={isLoading || isGoogleLoading || isPhoneLoading}>
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : "Login"}
                            </Button>
                        </form>
                        <div className="my-4 flex items-center">
                            <div className="flex-grow border-t border-white/20"></div>
                            <span className="flex-shrink mx-4 text-white/60 text-sm">OR</span>
                            <div className="flex-grow border-t border-white/20"></div>
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                            <Button variant="outline" className="w-full bg-transparent border-white/30 hover:bg-white/20 rounded-md" onClick={handleGoogleLogin} disabled={isLoading || isGoogleLoading || isPhoneLoading}>
                            {isGoogleLoading ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 381.5 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 126 21.5 173.5 58.5l-65.2 65.2c-21.5-20.5-52.4-32.5-88.3-32.5-68.5 0-124.2 55.7-124.2 124.2s55.7 124.2 124.2 124.2c76.3 0 102.7-56.5 106-82.5H248v-65.5h239.2c1.2 12.8 2.8 25.5 2.8 38.5z"></path></svg>
                                )}
                            Continue with Google
                            </Button>
                            <Dialog open={isPhoneModalOpen} onOpenChange={setIsPhoneModalOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" className="w-full bg-transparent border-white/30 hover:bg-white/20 rounded-md" disabled={isLoading || isGoogleLoading || isPhoneLoading}>
                                        <Phone className="mr-2 h-4 w-4" /> Phone
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-md bg-black/50 border-white/20 backdrop-blur-lg text-white">
                                    <DialogHeader>
                                        <DialogTitle>Sign in with Phone</DialogTitle>
                                        <DialogDescription>Enter your phone number to receive an OTP.</DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-4">
                                        {!confirmationResult ? (
                                            <>
                                                <Label htmlFor="phone-number">Phone Number</Label>
                                                <Input id="phone-number" type="tel" placeholder="+1 123 456 7890" value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} className="bg-white/10"/>
                                                <Button onClick={handlePhoneSignIn} disabled={isPhoneLoading} className="w-full">
                                                    {isPhoneLoading ? <Loader2 className="h-4 w-4 animate-spin"/> : "Send OTP"}
                                                </Button>
                                            </>
                                        ) : (
                                             <>
                                                <Label htmlFor="otp">Enter OTP</Label>
                                                <Input id="otp" type="text" placeholder="123456" value={phoneOtp} onChange={e => setPhoneOtp(e.target.value)} className="bg-white/10"/>
                                                <Button onClick={handleVerifyPhoneOtp} disabled={isPhoneLoading} className="w-full">
                                                    {isPhoneLoading ? <Loader2 className="h-4 w-4 animate-spin"/> : "Verify OTP & Login"}
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </DialogContent>
                            </Dialog>
                        </div>
                        <div className="mt-4 text-center text-sm">
                            Don't have an account?{' '}
                            <Link href="/signup" className="underline text-accent hover:text-accent/80">
                                Sign up
                            </Link>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        </div>

       <div className="fixed bottom-8 right-8 z-50">
            <Button size="icon" className="h-16 w-16 rounded-full shadow-lg bg-primary hover:bg-primary/80">
                <Mic className="h-8 w-8" />
            </Button>
        </div>
    </div>
  );
}

// This is required for Firebase Phone Auth
declare global {
  interface Window {
    recaptchaVerifier: RecaptchaVerifier;
  }
}

    