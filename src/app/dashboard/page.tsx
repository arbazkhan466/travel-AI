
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
import { doc, getDoc } from "firebase/firestore";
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
    async function fetchSuggestions() {
      // If there's no user, show generic suggestions and stop loading.
      if (!user) {
        setSuggestions(genericSuggestions);
        setIsLoadingSuggestions(false);
        return;
      }
      
      // If suggestions are already loaded from a fresh cache, don't re-fetch.
      if (suggestions.length > 0) {
        setIsLoadingSuggestions(false);
        return;
      }

      setIsLoadingSuggestions(true);
      let userProfile: UserProfile = {};

      try {
        const userDocRef = doc(db, "users", user.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
          const data = userDoc.data();
          userProfile = {
            travelStyle: data.travelStyle,
            interests: data.interests,
          };
        }
      
        const currentDate = new Date().toISOString().split('T')[0];
        
        const result = await getPersonalizedSuggestions({
          travelStyle: userProfile.travelStyle || 'any',
          interests: userProfile.interests || 'anything',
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
          // Fallback to generic suggestions on any error (including offline)
          setSuggestions(genericSuggestions);
      } finally {
          setIsLoadingSuggestions(false);
      }
    }

    // Wait until authentication is resolved before fetching.
    if (!isAuthLoading) {
      // Only refetch if navigator is online, otherwise rely on initial state (cache or empty)
      if (navigator.onLine) {
          fetchSuggestions();
      } else if (suggestions.length === 0) {
          // If offline and no cache, show generic suggestions
          setSuggestions(genericSuggestions);
          setIsLoadingSuggestions(false);
      } else {
          // If offline but we have cached suggestions, just stop loading
          setIsLoadingSuggestions(false);
      }
    }

  }, [user, isAuthLoading, suggestions.length]);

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
            {suggestions.map((trip, index) => (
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
