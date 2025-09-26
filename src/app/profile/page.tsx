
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
import { Award, Camera, Loader2, Shield, Star, Users, Briefcase } from "lucide-react"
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
    followers?: number;
    following?: number;
    trips?: number;
}

export default function ProfilePage() {
    const { user } = useAuth();
    const { toast } = useToast();

    const [profile, setProfile] = useState<Partial<UserProfile>>({
        displayName: '',
        email: '',
        photoURL: '',
        travelStyle: '',
        interests: '',
    });
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        async function fetchUserProfile() {
            if (user) {
                try {
                    const userDocRef = doc(db, "users", user.uid);
                    const userDoc = await getDoc(userDocRef);
                    if (userDoc.exists()) {
                        const data = userDoc.data();
                        setProfile(prev => ({ 
                            ...prev, 
                            displayName: user.displayName || data.displayName || '',
                            email: user.email || data.email || '',
                            photoURL: user.photoURL || data.photoURL || '',
                            ...data,
                            followers: data.followers || Math.floor(Math.random() * 1000), // mock
                            following: data.following || Math.floor(Math.random() * 500), // mock
                            trips: (data.bookings || []).length
                        }));
                    } else {
                         // Initialize with auth data if doc doesn't exist
                         setProfile(prev => ({ 
                            ...prev,
                            displayName: user.displayName || '',
                            email: user.email || '',
                            photoURL: user.photoURL || '',
                            followers: Math.floor(Math.random() * 1000), // mock
                            following: Math.floor(Math.random() * 500), // mock
                            trips: 0
                        }));
                    }
                } catch (error) {
                    console.error("Error fetching user profile:", error);
                     // If offline and data is not in cache, fallback to auth data
                    if (user) {
                        setProfile(prev => ({
                            ...prev,
                            displayName: user.displayName || '',
                            email: user.email || '',
                            photoURL: user.photoURL || '',
                        }));
                    }
                } finally {
                    setIsLoading(false);
                }
            } else {
                setIsLoading(false);
            }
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
            // Using setDoc with merge to create or update the document
            await setDoc(userDocRef, { 
                displayName: profile.displayName,
                email: profile.email 
            }, { merge: true });

            if (user.displayName !== profile.displayName && profile.displayName) {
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
            // Using setDoc with merge to ensure the doc exists
            await setDoc(userDocRef, {
                travelStyle: profile.travelStyle,
                interests: profile.interests,
            }, { merge: true });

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
             <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        )
    }

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight font-headline mb-6">Your Profile Settings</h1>
      <div className="grid gap-6 md:grid-cols-3">
        {/* Left Column for stats and rewards */}
        <div className="md:col-span-1 space-y-6">
           <Card>
            <CardContent className="p-6 text-center">
              <Avatar className="h-24 w-24 mx-auto mb-4">
                  <AvatarImage src={profile.photoURL || "https://picsum.photos/id/237/80/80"} data-ai-hint="user avatar" />
                  <AvatarFallback>{profile.displayName?.[0] || profile.email?.[0]}</AvatarFallback>
              </Avatar>
              <h2 className="text-2xl font-bold font-headline">{profile.displayName}</h2>
              <p className="text-sm text-muted-foreground">{profile.email}</p>
              <Button variant="outline" size="sm" className="mt-4"><Camera className="mr-2 h-4 w-4" /> Change Photo</Button>
            </CardContent>
            <CardContent className="p-6 border-t">
              <div className="flex justify-around text-center">
                  <div>
                      <p className="font-bold text-lg">{profile.followers || 0}</p>
                      <p className="text-sm text-muted-foreground">Followers</p>
                  </div>
                  <div>
                      <p className="font-bold text-lg">{profile.following || 0}</p>
                      <p className="text-sm text-muted-foreground">Following</p>
                  </div>
                  <div>
                      <p className="font-bold text-lg">{profile.trips || 0}</p>
                      <p className="text-sm text-muted-foreground">Trips</p>
                  </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Rewards & Badges</CardTitle>
              <CardDescription>Trophies from your adventures.</CardDescription>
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

        {/* Right column for forms */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Update your personal details here.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                      <Label htmlFor="displayName">Full Name</Label>
                      <Input id="displayName" name="displayName" value={profile.displayName || ''} onChange={handleInputChange} />
                  </div>
                  <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" name="email" type="email" value={profile.email || ''} readOnly disabled/>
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
                <Input id="travelStyle" name="travelStyle" placeholder="e.g., Backpacking, Luxury, Family, Adventure" value={profile.travelStyle || ''} onChange={handleInputChange} />
              </div>
               <div className="space-y-2">
                <Label htmlFor="interests">Interests</Label>
                <Textarea id="interests" name="interests" placeholder="e.g., Hiking, museums, food tours, photography, beaches" value={profile.interests || ''} onChange={handleInputChange} />
              </div>
              <Button onClick={handleSavePreferences} disabled={isSaving}>
                   {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Preferences
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
