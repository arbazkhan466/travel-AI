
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
import { useAuth } from "@/hooks/use-auth.tsx"
import { Award, Briefcase, Camera, Loader2, Shield, Star, UserPlus, Check } from "lucide-react"
import { useEffect, useState } from "react"
import { doc, getDoc, onSnapshot, setDoc, serverTimestamp } from "firebase/firestore"
import { db } from "@/lib/firebase/client"
import { useParams } from "next/navigation"
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { errorEmitter } from "@/firebase/error-emitter"
import { FirestorePermissionError } from "@/firebase/errors"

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
    uid: string;
}

export default function PublicProfilePage() {
    const { user: currentUser, isLoading: isAuthLoading } = useAuth();
    const { toast } = useToast();
    const params = useParams();
    const uid = params.uid as string;

    const [profile, setProfile] = useState<Partial<UserProfile> | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    
    const [requestSent, setRequestSent] = useState(false);
    const [isFriend, setIsFriend] = useState(false);

    useEffect(() => {
        if (!uid) return;
        setIsLoading(true);

        const userDocRef = doc(db, "users", uid);
        const unsubscribe = onSnapshot(userDocRef, (userDoc) => {
            if (userDoc.exists()) {
                const data = userDoc.data();
                setProfile({ 
                    ...data,
                    uid: userDoc.id,
                    followers: data.followers || Math.floor(Math.random() * 1000), // mock
                    following: data.following || Math.floor(Math.random() * 500), // mock
                    trips: (data.bookings || []).length
                });
            } else {
                setProfile(null);
            }
            setIsLoading(false);
        }, (error) => {
            const permissionError = new FirestorePermissionError({ path: userDocRef.path, operation: 'get' });
            errorEmitter.emit('permission-error', permissionError);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [uid]);

    useEffect(() => {
        if (!currentUser || !uid || isAuthLoading) return;
        
        const friendDocRef = doc(db, `users/${currentUser.uid}/friends`, uid);
        const unsub = onSnapshot(friendDocRef, (doc) => {
            setIsFriend(doc.exists());
        }, (error) => {
            const permissionError = new FirestorePermissionError({ path: friendDocRef.path, operation: 'get' });
            errorEmitter.emit('permission-error', permissionError);
        });
        return () => unsub();

    }, [uid, currentUser, isAuthLoading]);
    
    const handleFollowRequest = async () => {
        if (!currentUser || !profile || !profile.uid) return;
        try {
          const requestRef = doc(db, `users/${profile.uid}/friendRequests`, currentUser.uid);
          await setDoc(requestRef, {
            fromId: currentUser.uid,
            fromName: currentUser.displayName,
            fromAvatar: currentUser.photoURL || '',
            status: 'pending',
            createdAt: serverTimestamp(),
          });
          toast({ title: 'Success', description: `Follow request sent to ${profile.displayName}.` });
          setRequestSent(true);
        } catch (error) {
          console.error('Error sending follow request:', error);
          toast({ variant: 'destructive', title: 'Error', description: 'Could not send follow request.' });
        }
    };

    if (isLoading || isAuthLoading) {
        return (
             <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        )
    }
    
    if (!profile) {
         return (
             <div className="text-center">
                <h2 className="text-2xl font-bold">User not found</h2>
                <p className="text-muted-foreground">This profile could not be found.</p>
                <Button asChild className="mt-4">
                    <Link href="/explore">Go to Explore</Link>
                </Button>
            </div>
        )
    }

  return (
    <>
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
              {currentUser && currentUser.uid !== profile.uid && (
                 <Button
                    size="sm"
                    onClick={handleFollowRequest}
                    disabled={requestSent || isFriend}
                    variant={isFriend ? "secondary" : "default"}
                    className="mt-4"
                >
                    {isFriend ? <><Check className="mr-2 h-4 w-4" />Following</> : (requestSent ? <><Check className="mr-2 h-4 w-4" />Sent</> : <><UserPlus className="mr-2 h-4 w-4" />Follow</>)}
                </Button>
              )}
             
            </CardContent>
            <CardContent className="p-6 border-t">
              <div className="flex justify-around text-center">
                  <div>
                      <p className="font-bold text-lg">{profile.followers}</p>
                      <p className="text-sm text-muted-foreground">Followers</p>
                  </div>
                  <div>
                      <p className="font-bold text-lg">{profile.following}</p>
                      <p className="text-sm text-muted-foreground">Following</p>
                  </div>
                  <div>
                      <p className="font-bold text-lg">{profile.trips}</p>
                      <p className="text-sm text-muted-foreground">Trips</p>
                  </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="font-headline">Rewards & Badges</CardTitle>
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

        {/* Right column for feed/posts */}
        <div className="md:col-span-2 space-y-6">
            <h1 className="text-3xl font-bold tracking-tight font-headline">{profile.displayName}'s Posts</h1>
            <Card>
                <CardContent className="pt-6">
                    <p className="text-muted-foreground text-center">Posts will be displayed here.</p>
                </CardContent>
            </Card>
        </div>
      </div>
    </>
  )
}
