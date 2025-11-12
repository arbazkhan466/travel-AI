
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
import { Loader2, Phone, Sparkles, Globe, Lock, HelpCircle, Check, X } from 'lucide-react';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { Dialog, DialogTrigger, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { suggestUsername } from '@/ai/flows/suggest-username';
import { useDebounce } from 'use-debounce';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { FirestorePermissionError } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';

export default function SignupPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isPhoneLoading, setIsPhoneLoading] = useState(false);

  const [username, setUsername] = useState('');
  const [debouncedUsername] = useDebounce(username, 500);
  const [isUsernameAvailable, setIsUsernameAvailable] = useState<boolean | null>(null);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [suggestedUsernames, setSuggestedUsernames] = useState<string[]>([]);
  const [isSuggestingUsernames, setIsSuggestingUsernames] = useState(false);
  
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [interests, setInterests] = useState('');

  // Step management
  const [step, setStep] = useState(1); // 1: Form, 2: OTP
  const [otp, setOtp] = useState('');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  
  const [formData, setFormData] = useState<any>(null);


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
        setUsernameError('4-15 chars, letters, numbers, _, starts with a letter.');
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


  const setupRecaptcha = useCallback(() => {
    if (typeof window !== 'undefined' && !window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier('recaptcha-container', {
            'size': 'invisible',
            'callback': (response: any) => { /* reCAPTCHA solved */ }
        }, auth);
    }
  }, []);

  useEffect(() => {
    setupRecaptcha();
  }, [setupRecaptcha]);
  
  const handleSuggestUsernames = async () => {
    if (!fullName) {
        toast({ variant: 'destructive', title: 'Full Name Required', description: 'Please enter your full name to get suggestions.' });
        return;
    }
    setIsSuggestingUsernames(true);
    setSuggestedUsernames([]);
    try {
        const result = await suggestUsername({ name: fullName, interests });
        const availabilityChecks = await Promise.all(
            result.usernames.map(async (uname) => {
                const usernameDocRef = doc(db, 'usernames', uname);
                const docSnap = await getDoc(usernameDocRef);
                return !docSnap.exists() ? uname : null;
            })
        );
        const availableNames = availabilityChecks.filter((name): name is string => name !== null);
        setSuggestedUsernames(availableNames.slice(0, 3)); 

    } catch(e) {
        toast({ variant: 'destructive', title: 'AI Error', description: 'Could not suggest usernames at this time.' });
    } finally {
        setIsSuggestingUsernames(false);
    }
  }

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);

    if (isUsernameAvailable === false || usernameError !== null) {
        toast({ variant: 'destructive', title: 'Signup Failed', description: 'Please choose an available and valid username.' });
        setIsLoading(false);
        return;
    }

    const form = new FormData(event.currentTarget);
    const password = form.get('password') as string;
    const confirmPassword = form.get('confirm-password') as string;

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

    const currentFormData = {
        email: form.get('email') as string,
        password: password,
        username: form.get('username') as string,
        fullName: form.get('fullName') as string,
        accountType: form.get('accountType') as string,
    };
    setFormData(currentFormData);

    try {
        const functions = getFunctions(auth.app);
        const sendOTP = httpsCallable(functions, 'sendOTP');
        await sendOTP({ email: currentFormData.email });

        toast({ title: 'OTP Sent', description: 'A 6-digit code has been sent to your email.' });
        setStep(2); // Move to OTP step
    } catch (error: any) {
        toast({ variant: 'destructive', title: 'Failed to Send OTP', description: error.message });
    } finally {
        setIsLoading(false);
    }
  };
  
  const handleOtpVerification = async () => {
    if (!formData) return;
    setIsVerifyingOtp(true);
    
    try {
        const functions = getFunctions(auth.app);
        const verifyOTP = httpsCallable(functions, 'verifyOTP');
        const result = await verifyOTP({ email: formData.email, otp });
        
        if ((result.data as any).verified) {
             toast({ title: 'OTP Verified!', description: 'Creating your account...' });
             await createAccount();
        } else {
            throw new Error('Invalid OTP');
        }

    } catch (error: any) {
        toast({ variant: 'destructive', title: 'Verification Failed', description: error.message || 'Incorrect or expired OTP.' });
        setIsVerifyingOtp(false);
    }
  }
  
  const createAccount = async () => {
    if (!formData) return;
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        formData.email,
        formData.password
      );
      const user = userCredential.user;
      await sendEmailVerification(user);
      await updateProfile(user, { displayName: formData.fullName });

      const userData = {
        uid: user.uid,
        username: formData.username,
        fullName: formData.fullName,
        email: user.email,
        profilePic: `https://picsum.photos/seed/${user.uid}/80/80`,
        accountType: formData.accountType,
        createdAt: serverTimestamp(),
        lastLogin: serverTimestamp(),
        otpVerified: true,
        bio: '',
        followers: [],
        following: [],
        trips: [],
        preferences: [],
      };

      const userDocRef = doc(db, 'users', user.uid);
      const usernameDocRef = doc(db, 'usernames', formData.username);

      const batch = [
        setDoc(userDocRef, userData),
        setDoc(usernameDocRef, { uid: user.uid }),
      ];

      await Promise.all(batch).catch((serverError) => {
        // This is the correct way to handle permission errors now.
        const permissionError = new FirestorePermissionError({
          path: 'batch-write: /users and /usernames',
          operation: 'create',
          requestResourceData: {
            user: userData,
            username: { uid: user.uid },
          },
        });
        errorEmitter.emit('permission-error', permissionError);
        // We re-throw the original error if we don't want to swallow it,
        // but the important part is emitting our detailed one.
        throw serverError;
      });

      toast({
        title: 'Account Created!',
        description: 'Please check your inbox to verify your email address.',
      });
      router.push('/plan');
    } catch (error: any) {
      // This will catch Firebase Auth errors (e.g., email-already-in-use) or re-thrown Firestore errors.
      if (!errorEmitter.listenerCount('permission-error')) {
          toast({
            variant: 'destructive',
            title: 'Signup Failed',
            description: error.message,
          });
      }
    } finally {
      setIsVerifyingOtp(false);
      setStep(1); // Reset form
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
        const username = user.email?.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') || `user_${user.uid.substring(0, 5)}`;
        const usernameDoc = await getDoc(doc(db, "usernames", username));
        const finalUsername = !usernameDoc.exists() ? username : `${username}_${user.uid.substring(0, 3)}`;

        const userData = {
            uid: user.uid,
            id: user.uid,
            username: finalUsername,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL || `https://picsum.photos/seed/${user.uid}/80/80`,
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
        
        setDoc(userDocRef, userData)
            .catch((serverError) => {
                const permissionError = new FirestorePermissionError({
                  path: userDocRef.path,
                  operation: 'create',
                  requestResourceData: userData,
                });
                errorEmitter.emit('permission-error', permissionError);
            });

        setDoc(doc(db, "usernames", finalUsername), { uid: user.uid })
            .catch((serverError) => {
                const permissionError = new FirestorePermissionError({
                  path: doc(db, "usernames", finalUsername).path,
                  operation: 'create',
                  requestResourceData: { uid: user.uid },
                });
                errorEmitter.emit('permission-error', permissionError);
            });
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

  return (
    <>
    <div className="w-full min-h-screen lg:grid lg:grid-cols-2 auth-bg text-white">
      <div id="recaptcha-container"></div>
      <div className="flex items-center justify-center py-12">
        <Card className="w-full max-w-md bg-white/10 border-white/20 backdrop-blur-sm text-white shadow-[0_0_25px_rgba(147,112,219,0.3)]">
          <CardHeader className="text-center">
            <div className="flex justify-center items-center gap-2 mb-4">
               <Logo className="h-8 w-8 text-primary" />
              <h1 className="text-3xl font-bold font-headline">Let'sTravel</h1>
            </div>
            <CardTitle className="text-2xl font-bold">Create an Account</CardTitle>
            <CardDescription className="text-white/80">
              {step === 1 ? "Enter your information to get started." : "Verify your email to continue."}
            </CardDescription>
            <div className="flex w-full justify-center items-center gap-2 pt-4">
                <div className={`flex items-center gap-2 ${step >= 1 ? 'text-primary' : 'text-white/50'}`}>
                    <div className={`h-6 w-6 rounded-full flex items-center justify-center text-sm ${step >= 1 ? 'bg-primary text-white' : 'bg-white/20'}`}>1</div>
                    <span className="text-xs">Details</span>
                </div>
                <div className={`flex-1 h-0.5 ${step > 1 ? 'bg-primary' : 'bg-white/20'}`}></div>
                <div className={`flex items-center gap-2 ${step >= 2 ? 'text-primary' : 'text-white/50'}`}>
                    <div className={`h-6 w-6 rounded-full flex items-center justify-center text-sm ${step >= 2 ? 'bg-primary text-white' : 'bg-white/20'}`}>2</div>
                    <span className="text-xs">Verify</span>
                </div>
                 <div className={`flex-1 h-0.5 ${step > 2 ? 'bg-primary' : 'bg-white/20'}`}></div>
                <div className={`flex items-center gap-2 ${step >= 3 ? 'text-primary' : 'text-white/50'}`}>
                     <div className={`h-6 w-6 rounded-full flex items-center justify-center text-sm ${step >= 3 ? 'bg-primary text-white' : 'bg-white/20'}`}>3</div>
                    <span className="text-xs">Welcome</span>
                </div>
            </div>
          </CardHeader>
          <CardContent>
            {step === 1 && (
            <form onSubmit={handleFormSubmit} className="grid gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input id="fullName" name="fullName" placeholder="Sofia Davis" required className="bg-white/10 border-white/20 rounded-md focus:shadow-[0_0_15px_rgba(147,112,219,0.5)] transition-shadow" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="username" className="flex items-center gap-1">Username <TooltipProvider><Tooltip><TooltipTrigger type="button"><HelpCircle className="h-3 w-3 text-white/50" /></TooltipTrigger><TooltipContent><p className="max-w-xs">You can create multiple usernames with the same email.</p></TooltipContent></Tooltip></TooltipProvider></Label>
                    <div className="relative">
                        <Input id="username" name="username" placeholder="sofiadavis" required className="bg-white/10 border-white/20 rounded-md focus:shadow-[0_0_15px_rgba(147,112,219,0.5)] transition-shadow" value={username} onChange={(e) => setUsername(e.target.value)} minLength={4} maxLength={15} />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs">
                            {isCheckingUsername ? <Loader2 className="h-4 w-4 animate-spin" /> : 
                             isUsernameAvailable === true ? <Check className="h-4 w-4 text-green-400"/> : 
                             isUsernameAvailable === false ? <X className="h-4 w-4 text-red-400"/> : null}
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
                <Input id="email" name="email" type="email" placeholder="m@example.com" required className="bg-white/10 border-white/20 rounded-md focus:shadow-[0_0_15px_rgba(147,112,219,0.5)] transition-shadow" value={email} onChange={e => setEmail(e.target.value)} />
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
              <Button type="submit" className="w-full bg-primary hover:bg-primary/80 rounded-md" disabled={isLoading || isGoogleLoading || isPhoneLoading || isUsernameAvailable === false}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Verify with OTP"}
              </Button>
            </form>
            )}
            
            {step === 2 && (
                <div className="space-y-4">
                    <p className="text-center text-sm text-white/80">
                        Enter the 6-digit code sent to <strong>{formData?.email}</strong>.
                    </p>
                    <Input 
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="123456" 
                        required 
                        className="bg-white/10 border-white/20 rounded-md text-center text-lg tracking-[1em] h-14"
                        maxLength={6}
                    />
                    <div className="flex gap-2">
                        <Button variant="ghost" onClick={() => setStep(1)} className="w-full">Back</Button>
                         <Button onClick={handleOtpVerification} className="w-full" disabled={isVerifyingOtp || otp.length < 6}>
                            {isVerifyingOtp ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Create Account"}
                         </Button>
                    </div>
                    <p className="text-xs text-center text-white/50">Didn't receive the code? <button className="underline">Resend</button></p>
                </div>
            )}

             <div className="my-4 flex items-center">
                <div className="flex-grow border-t border-white/20"></div>
                <span className="flex-shrink mx-4 text-white/60 text-sm">OR</span>
                <div className="flex-grow border-t border-white/20"></div>
            </div>
             <div className="grid grid-cols-1 gap-4">
                <Button variant="outline" className="w-full bg-transparent border-white/30 hover:bg-white/20 rounded-md" type="button" onClick={handleGoogleLogin} disabled={isLoading || isGoogleLoading || isPhoneLoading}>
                  {isGoogleLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 381.5 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 126 21.5 173.5 58.5l-65.2 65.2c-21.5-20.5-52.4-32.5-88.3-32.5-68.5 0-124.2 55.7-124.2 124.2s55.7 124.2 124.2 124.2c76.3 0 102.7-56.5 106-82.5H248v-65.5h239.2c1.2 12.8 2.8 25.5 2.8 38.5z"></path></svg>
                    )}
                  Continue with Google
                </Button>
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
    </div>
    </>
  );
}

// This is required for Firebase Phone Auth
declare global {
  interface Window {
    recaptchaVerifier: RecaptchaVerifier;
  }
}

    