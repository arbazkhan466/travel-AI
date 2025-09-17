
'use client';

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/hooks/use-auth.tsx"
import { Award, Camera, Loader2, Shield, Star } from "lucide-react"
import { useEffect, useState } from "react"
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore"
import { db } from "@/lib/firebase/client"
import { useToast } from "@/hooks/use-toast"
import { updateProfile } from "firebase/auth"

const rewards = [
    { icon: Star, name: 'First Trip', color: 'text-yellow-500' },
    { icon: Award, name: 'Parisian Explorer', color: 'text-blue-500' },
    { icon: Shield, name: 'Safety First', color: 'text-green-500' },
    { icon: Camera, name: 'Shutterbug', color: 'text-purple-500' },
    { icon: Award, name: 'Asian Voyager', color: 'text-red-500' },
    { icon: Star, name: 'Frequent Flyer', color: 'text-yellow-500' },
]

interface UserProfile {
    displayName: string;
    email: string;
    photoURL: string;
    travelStyle: string;
    interests: string;
}

export default function ProfilePage() {
    const { user } = useAuth();
    const { toast } = useToast();

    const [profile, setProfile] = useState<Partial<UserProfile>>({
        displayName: user?.displayName || '',
        email: user?.email || '',
        photoURL: user?.photoURL || '',
        travelStyle: '',
        interests: '',
    });
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        async function fetchUserProfile() {
            if (user) {
                const userDocRef = doc(db, "users", user.uid);
                const userDoc = await getDoc(userDocRef);
                if (userDoc.exists()) {
                    setProfile(prev => ({ ...prev, ...userDoc.data() }));
                }
            }
            setIsLoading(false);
        }
        fetchUserProfile();
    }, [user]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setProfile(prev => ({ ...prev, [name]: value }));
    };

    const handleUpdateProfile = async () => {
        if (!user) return;
        setIsSaving(true);
        try {
            const userDocRef = doc(db, "users", user.uid);
            await setDoc(userDocRef, { 
                displayName: profile.displayName,
                email: profile.email 
            }, { merge: true });

            if (user.displayName !== profile.displayName) {
                await updateProfile(user, { displayName: profile.displayName });
            }

            toast({
                title: 'Profile Updated',
                description: 'Your personal information has been saved.',
            });
        } catch (error) {
            console.error("Error updating profile: ", error);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Could not update your profile.',
            });
        }
        setIsSaving(false);
    };

    const handleSavePreferences = async () => {
         if (!user) return;
        setIsSaving(true);
        try {
            const userDocRef = doc(db, "users", user.uid);
            await updateDoc(userDocRef, {
                travelStyle: profile.travelStyle,
                interests: profile.interests,
            });
             toast({
                title: 'Preferences Saved',
                description: 'Your travel preferences have been updated.',
            });
        } catch (error) {
            console.error("Error saving preferences: ", error);
             toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Could not save your preferences.',
            });
        }
        setIsSaving(false);
    };
    
    if (isLoading) {
        return (
             <div className="flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        )
    }

  return (
    <div className="grid gap-6 md:grid-cols-3">
      <div className="md:col-span-2 space-y-6">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Your Profile</h1>
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>Update your photo and personal details here.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
                <Avatar className="h-20 w-20">
                    <AvatarImage src={profile.photoURL || "https://picsum.photos/id/237/80/80"} data-ai-hint="user avatar" />
                    <AvatarFallback>{profile.displayName?.[0] || profile.email?.[0]}</AvatarFallback>
                </Avatar>
                <Button variant="outline">Change Photo</Button>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="displayName">Full Name</Label>
                    <Input id="displayName" name="displayName" value={profile.displayName} onChange={handleInputChange} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" name="email" type="email" value={profile.email} readOnly/>
                </div>
            </div>
             <Button onClick={handleUpdateProfile} disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Profile
            </Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Travel Preferences</CardTitle>
            <CardDescription>Help our AI tailor the perfect trips for you.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="travelStyle">Travel Style</Label>
              <Input id="travelStyle" name="travelStyle" placeholder="e.g., Backpacking, Luxury, Family, Adventure" value={profile.travelStyle} onChange={handleInputChange} />
            </div>
             <div className="space-y-2">
              <Label htmlFor="interests">Interests</Label>
              <Textarea id="interests" name="interests" placeholder="e.g., Hiking, museums, food tours, photography, beaches" value={profile.interests} onChange={handleInputChange} />
            </div>
            <Button onClick={handleSavePreferences} disabled={isSaving}>
                 {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Preferences
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="md:col-span-1 space-y-6">
        <h2 className="text-2xl font-bold tracking-tight font-headline">Rewards & Badges</h2>
        <Card>
          <CardHeader>
            <CardTitle>Your Collection</CardTitle>
            <CardDescription>Trophies from your adventures across the globe.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-4">
            {rewards.map((reward, index) => {
                const Icon = reward.icon;
                return (
                    <div key={index} className="flex flex-col items-center text-center gap-2 p-2 rounded-lg bg-muted/50">
                        <Icon className={`h-10 w-10 ${reward.color}`} />
                        <p className="text-xs font-medium">{reward.name}</p>
                    </div>
                )
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
