
'use client';

import Image from "next/image"
import {
  Bot,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  Download,
  Leaf,
  Loader2,
  MapPin,
  Share2,
  WifiOff,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Link from "next/link"
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { useParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { errorEmitter } from "@/firebase/error-emitter"
import { FirestorePermissionError } from "@/firebase/errors"

interface Booking {
  id: string;
  type: string;
  details: any;
  bookingDate: string;
  status: 'Confirmed' | 'Cancelled' | 'Upcoming' | 'Planned';
  name?: string;
}

const getTripTitle = (booking: Booking | null) => {
    if (!booking) return 'Loading trip...';
    if (booking.type === 'plan') {
        return booking.name || `Plan for ${booking.details.destination || 'your trip'}`;
    }
    switch (booking.type) {
        case 'flight':
            return `Flight: ${booking.details.from} to ${booking.details.to}`;
        case 'hotel':
            return booking.details.name;
        case 'car':
            return `Car Rental: ${booking.details.name}`;
        case 'train':
            return `Train: ${booking.details.departureStation} to ${booking.details.arrivalStation}`;
        case 'bus':
            return `Bus from ${booking.details.departure.split(' at ')[0]} to ${booking.details.arrival.split(' at ')[0]}`;
        default:
            return `Booking Details`;
    }
};

const getTripImage = (booking: Booking | null) => {
    if (!booking) return "https://picsum.photos/1600/400";
     if (booking.type === 'plan' && booking.details.destination) {
        return `https://picsum.photos/seed/${booking.details.destination}/1600/400`;
    }
    return booking.details.imageUrl || `https://picsum.photos/seed/${booking.id}/1600/400`;
}

const getTripAiHint = (booking: Booking | null) => {
    if (!booking) return 'travel background';
    if (booking.type === 'plan' && booking.details.destination) {
        return `landscape ${booking.details.destination}`;
    }
    return booking.details.aiHint || 'travel image';
}

const getTripLocation = (booking: Booking | null) => {
    if (!booking) return '';
    if (booking.type === 'plan') return booking.details.destination || booking.details.destinations || 'various';
    if (booking.details.location) return booking.details.location;
    if (booking.details.destination) return booking.details.destination;
    if (booking.details.to) return booking.details.to;
    if (booking.details.arrivalStation) return booking.details.arrivalStation;
    if (booking.details.name) return booking.details.name;
    return 'N/A';
}


export default function TripDetailPage() {
    const { user, isLoading: isAuthLoading } = useAuth();
    const params = useParams();
    const { id } = params;
    const [trip, setTrip] = useState<Booking | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (isAuthLoading) {
            return;
        }
        if (!user || !id) {
            setIsLoading(false);
            setTrip(null);
            return;
        }

        setIsLoading(true);
        const userDocRef = doc(db, "users", user.uid);
        const unsubscribe = onSnapshot(userDocRef, (doc) => {
            if (doc.exists()) {
                const userData = doc.data();
                const bookings = userData.bookings as Booking[] || [];
                const foundTrip = bookings.find(b => b.id === id);
                setTrip(foundTrip || null);
            } else {
                setTrip(null);
            }
            setIsLoading(false);
        }, (error) => {
            const permissionError = new FirestorePermissionError({ path: userDocRef.path, operation: 'get' });
            errorEmitter.emit('permission-error', permissionError);
            setTrip(null);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user, id, isAuthLoading]);

  if (isLoading || isAuthLoading) {
    return <div className="flex justify-center items-center py-20"><Loader2 className="h-10 w-10 animate-spin" /></div>
  }
  
  if (!trip) {
    return (
        <div className="text-center">
            <h2 className="text-2xl font-bold">Trip not found</h2>
            <p className="text-muted-foreground">This trip or booking could not be found in your account.</p>
            <Button asChild className="mt-4">
                <Link href="/trips">Go to My Trips</Link>
            </Button>
        </div>
    )
  }

  const isPlan = trip.type === 'plan';

  return (
    <>
      <div className="relative h-64 w-full rounded-lg overflow-hidden mb-6">
        <Image
          src={getTripImage(trip)}
          alt={getTripTitle(trip)}
          fill
          objectFit="cover"
          className="dark:brightness-75"
          data-ai-hint={getTripAiHint(trip)}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-6 left-6 text-white">
          <Badge className="mb-2">{trip.type.charAt(0).toUpperCase() + trip.type.slice(1)}</Badge>
          <h1 className="text-4xl font-bold font-headline">{getTripTitle(trip)}</h1>
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-2"><MapPin className="h-4 w-4"/> {getTripLocation(trip)}</div>
            <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4"/> {isPlan ? 'Planned' : 'Booked'} on {new Date(trip.bookingDate).toLocaleDateString()}</div>
          </div>
        </div>
        <div className="absolute top-4 right-4 flex gap-2">
            <Button variant="secondary" size="icon"><Share2 className="h-4 w-4" /></Button>
            <Link href="/trips"><Button variant="secondary"><ChevronLeft className="h-4 w-4 mr-2" /> Back to Trips</Button></Link>
        </div>
      </div>
      
      <Tabs defaultValue={isPlan ? "itinerary" : "details"} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          {!isPlan && <TabsTrigger value="details">Booking Details</TabsTrigger>}
          <TabsTrigger value="summary">Trip Tools</TabsTrigger>
          <TabsTrigger value="itinerary">{isPlan ? "Saved Plan" : "AI Itinerary"}</TabsTrigger>
        </TabsList>
        
        {!isPlan && (
          <TabsContent value="details" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="font-headline">Your Booking Confirmation</CardTitle>
                <CardDescription>All the details for your confirmed booking.</CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="whitespace-pre-wrap font-body text-sm bg-muted p-4 rounded-md">{JSON.stringify(trip.details, null, 2)}</pre>
              </CardContent>
            </Card>
          </TabsContent>
        )}
        
        <TabsContent value="summary" className="mt-4 grid gap-6 md:grid-cols-2">
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">Auto-Marked Map</CardTitle>
                    <CardDescription>All the places you've been and are going to.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Image src={`https://maps.googleapis.com/maps/api/staticmap?center=${encodeURIComponent(getTripLocation(trip) || 'world')}&zoom=10&size=800x600&maptype=roadmap&key=${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}`} data-ai-hint="city map" width={800} height={600} className="rounded-md" alt={`Map of ${getTripLocation(trip)}`}/>
                </CardContent>
            </Card>
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="font-headline">Expense Tracker</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">$0 / $0</p>
                        <Progress value={0} className="mt-2" />
                        <div className="flex justify-between text-sm text-muted-foreground mt-1">
                            <span>Spent</span>
                            <span>Budget</span>
                        </div>
                        <Button className="mt-4 w-full"><Bot className="h-4 w-4 mr-2" /> AI Bill Splitter</Button>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="font-headline">Challenge Stats</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-4">
                            <CheckCircle2 className="h-8 w-8 text-green-500" />
                            <div>
                                <p className="font-bold">0 / 0 Challenges Completed</p>
                                <p className="text-sm text-muted-foreground">Start a challenge on the explore page!</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="font-headline">Downloads & More</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="offline-mode" className="flex items-center gap-2"><WifiOff className="h-4 w-4"/> Save for Offline</Label>
                            <Switch id="offline-mode"/>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                            <p className="flex items-center gap-2 text-sm"><Leaf className="h-4 w-4 text-green-600"/> Your Eco-Score</p>
                            <Badge variant="outline" className="text-green-600 border-green-600">N/A</Badge>
                        </div>
                        <Button className="w-full"><Download className="h-4 w-4 mr-2"/> Download Trip Diary</Button>
                    </CardContent>
                </Card>
            </div>
        </TabsContent>
        
        <TabsContent value="itinerary" className="mt-4">
            <Card>
                <CardHeader>
                    <CardTitle className="font-headline">{isPlan ? "Your AI-Generated Plan" : "AI-Suggested Itinerary"}</CardTitle>
                    <CardDescription>{isPlan ? "The itinerary you saved from the planner." : "A suggested day-by-day guide for your trip location."}</CardDescription>
                </CardHeader>
                <CardContent>
                   {isPlan ? (
                     <pre className="whitespace-pre-wrap font-body text-sm bg-muted p-4 rounded-md">{trip.details.itinerary || trip.details.plan}</pre>
                   ) : (
                    <div className="text-center text-muted-foreground p-8">
                      <Bot className="h-12 w-12 mx-auto mb-4" />
                      <p>This feature is coming soon!</p>
                      <p className="text-sm">Our AI will soon be able to generate a detailed itinerary based on your booking details.</p>
                    </div>
                   )}
                </CardContent>
            </Card>
        </TabsContent>
      </Tabs>
    </>
  )
}
