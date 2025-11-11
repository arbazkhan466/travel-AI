
'use client';

import Link from "next/link"
import Image from "next/image"
import { ArrowUpRight, Plane, Loader2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";
import { getPersonalizedSuggestions } from "@/ai/flows/get-personalized-suggestions";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import type { Suggestion } from "@/ai/schemas";

interface UserProfile {
    travelStyle?: string;
    interests?: string;
}

const genericSuggestions: Suggestion[] = [
    {
      title: "Mysore Dasara Festival",
      description: "Experience the world-famous Dasara festival in Mysore. A spectacular procession of elephants, music, and culture.",
      imageUrl: "https://picsum.photos/seed/dasara/600/400",
      aiHint: "indian festival",
      tag: "Festival",
    },
    {
      title: "Oktoberfest in Munich",
      description: "Join the world's largest beer festival. Enjoy traditional Bavarian music, food, and of course, beer.",
      imageUrl: "https://picsum.photos/seed/oktoberfest/600/400",
      aiHint: "beer festival",
      tag: "Event",
    },
    {
      title: "Cherry Blossoms in Kyoto",
      description: "Witness the stunning beauty of cherry blossoms in full bloom. A magical experience in Japan's ancient capital.",
      imageUrl: "https://picsum.photos/seed/kyoto-cherry/600/400",
      aiHint: "cherry blossom",
      tag: "Seasonal",
    },
];

const getInitialSuggestions = (): Suggestion[] => {
    try {
      if (typeof window !== 'undefined') {
        const cached = localStorage.getItem('dashboard_suggestions');
        if (cached) {
            const { data, timestamp } = JSON.parse(cached);
            // Use cache if less than an hour old
            if (Date.now() - timestamp < 3600000) {
                return data;
            }
        }
      }
    } catch (error) {
        console.error("Could not read suggestions from localStorage", error);
    }
    return [];
};


export default function DashboardPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [suggestions, setSuggestions] = useState<Suggestion[]>(getInitialSuggestions);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(true);

  useEffect(() => {
    let unsubscribe: () => void = () => {};

    // Wait until authentication is resolved before fetching.
    if (isAuthLoading) {
      return;
    }

    // Function to fetch personalized suggestions
    async function fetchSuggestions(profile: UserProfile = {}) {
      setIsLoadingSuggestions(true);
      try {
        const currentDate = new Date().toISOString().split('T')[0];
        const result = await getPersonalizedSuggestions({
          travelStyle: profile.travelStyle || 'any',
          interests: profile.interests || 'anything',
          currentLocation: 'Mysore, India', // Placeholder for demonstration
          currentDate: currentDate
        });
        
        if (result.suggestions && result.suggestions.length > 0) {
          setSuggestions(result.suggestions);
          if (typeof window !== 'undefined') {
            localStorage.setItem('dashboard_suggestions', JSON.stringify({ data: result.suggestions, timestamp: Date.now() }));
          }
        } else {
          setSuggestions(genericSuggestions);
        }
      } catch (error) {
        console.error("Failed to fetch personalized suggestions:", error);
        setSuggestions(genericSuggestions);
      } finally {
        setIsLoadingSuggestions(false);
      }
    }

    if (user) {
      // If suggestions are already loaded from a fresh cache, don't re-fetch.
      if (suggestions.length > 0) {
        setIsLoadingSuggestions(false);
      }

      const userDocRef = doc(db, "users", user.uid);
      unsubscribe = onSnapshot(userDocRef, (doc) => {
        const userProfile = doc.data() as UserProfile;
        // Only fetch suggestions if we are online and don't have fresh cached suggestions
        if (navigator.onLine && suggestions.length === 0) {
          fetchSuggestions(userProfile);
        }
      }, (error) => {
        console.error("Error with user snapshot:", error);
        // Fallback if snapshot fails (e.g. offline on first load)
        if (suggestions.length === 0) {
          setSuggestions(genericSuggestions);
        }
        setIsLoadingSuggestions(false);
      });

    } else {
      // No user, show generic suggestions
      setSuggestions(genericSuggestions);
      setIsLoadingSuggestions(false);
    }

    return () => unsubscribe();
  }, [user, isAuthLoading]);

  return (
    <>
      <div className="flex items-center">
        <div className="flex-1">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight font-headline">
            Welcome back, {user?.displayName || 'Traveler'}!
          </h1>
          <p className="text-muted-foreground">
            Here&apos;s your launchpad for your next great adventure.
          </p>
        </div>
        <div className="flex items-center gap-2">
            <Link href="/plan">
                <Button>
                    <Plane className="mr-2 h-4 w-4" /> Plan a New Trip
                </Button>
            </Link>
        </div>
      </div>
      <div className="flex flex-col gap-6">
        <section>
          <h2 className="text-xl font-semibold tracking-tight font-headline mb-4">Smart Suggestions</h2>
          {isLoadingSuggestions ? (
             <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                    <Card key={i}>
                        <CardContent className="p-6 space-y-4">
                           <div className="aspect-video w-full bg-muted rounded-md animate-pulse"></div>
                           <div className="space-y-2">
                               <div className="h-6 w-3/4 bg-muted rounded-md animate-pulse"></div>
                               <div className="h-4 w-full bg-muted rounded-md animate-pulse"></div>
                               <div className="h-4 w-5/6 bg-muted rounded-md animate-pulse"></div>
                           </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
          ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {suggestions.filter(trip => trip.imageUrl && trip.imageUrl.startsWith('https://')).map((trip, index) => (
              <Card key={index} className="overflow-hidden group">
                <div className="relative h-48 w-full">
                  <Image src={trip.imageUrl} alt={trip.title} fill objectFit="cover" data-ai-hint={trip.aiHint} />
                  <Badge variant="default" className="absolute top-3 right-3 bg-accent text-accent-foreground">{trip.tag}</Badge>
                </div>
                <CardHeader>
                  <CardTitle className="font-headline">{trip.title}</CardTitle>
                  <CardDescription>{trip.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" size="sm" className="w-full">
                    Explore
                    <ArrowUpRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
          )}
        </section>

        <section>
          <h2 className="text-xl font-semibold tracking-tight font-headline mb-4">Recent Activity</h2>
            <Card>
                <CardHeader>
                    <CardTitle>Your Last Trip: Parisian Dreams</CardTitle>
                    <CardDescription>You've completed 8/10 challenges and earned 2 new badges!</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">Ready to see your summary or plan what's next?</p>
                     <div className="flex gap-2">
                        <Link href="/trips/1">
                            <Button variant="secondary">View Trip Summary</Button>
                        </Link>
                        <Link href="/plan">
                            <Button>Plan Again</Button>
                        </Link>
                    </div>
                </CardContent>
            </Card>
        </section>
      </div>
    </>
  )
}
