
'use client';

import Link from "next/link";
import Image from "next/image";
import { Loader2, PlusCircle, Ticket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/hooks/use-auth.tsx";
import { useEffect, useState } from "react";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase/client";
import { format } from "date-fns";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";

// Define a type for the booking structure
interface Booking {
  id: string;
  type: string;
  details: any;
  bookingDate: string;
  status: 'Confirmed' | 'Cancelled' | 'Upcoming' | 'Planned';
  name?: string; // For saved plans
}

interface UserProfile {
    bookings: Booking[];
}

const getTripTitle = (booking: Booking) => {
    if (booking.type === 'plan') {
        return booking.name || `Plan for ${booking.details.destination || booking.details.destinations || 'your trip'}`;
    }
    switch (booking.type) {
        case 'flight':
            return `${booking.details.from} to ${booking.details.to}`;
        case 'hotel':
            return booking.details.name;
        case 'car':
            return `Car Rental: ${booking.details.name}`;
        case 'train':
            return `${booking.details.departureStation} to ${booking.details.arrivalStation}`;
        case 'bus':
            return `Bus from ${booking.details.departure.split(' at ')[0]} to ${booking.details.arrival.split(' at ')[0]}`;
        default:
            return `Booking: ${booking.id}`;
    }
};

const getTripDates = (booking: Booking) => {
    // This is a simplified version. A real app would need more robust date handling.
    if (booking.type === 'plan') {
        if(booking.details.startDate) {
            try { return `${format(new Date(booking.details.startDate), 'MMM dd')} - ${format(new Date(booking.details.endDate), 'MMM dd, yyyy')}`; } catch { /* ignore invalid date */ }
        }
        if(booking.details.duration) {
            return `Planned for ${booking.details.duration} days`;
        }
    }
    if (booking.details.departDate) {
        try { return format(new Date(booking.details.departDate), 'MMM dd, yyyy'); } catch { /* ignore invalid date */ }
    }
    if (booking.details.checkIn) {
        try { return `${format(new Date(booking.details.checkIn), 'MMM dd')} - ${format(new Date(booking.details.checkOut), 'MMM dd, yyyy')}`; } catch { /* ignore invalid date */ }
    }
     if (booking.details.date) {
        try { return format(new Date(booking.details.date), 'MMM dd, yyyy'); } catch { /* ignore invalid date */ }
    }
    return `Booked on ${format(new Date(booking.bookingDate), 'MMM dd, yyyy')}`;
};

const getTripImage = (booking: Booking) => {
    if (booking.type === 'plan' && (booking.details.destination || booking.details.destinations)) {
        const location = booking.details.destination || booking.details.destinations.split(',')[0];
        return `https://picsum.photos/seed/${location}/600/400`;
    }
    return booking.details.imageUrl || `https://picsum.photos/seed/${booking.id}/600/400`;
}

const getTripAiHint = (booking: Booking) => {
    if (booking.type === 'plan' && (booking.details.destination || booking.details.destinations)) {
        const location = booking.details.destination || booking.details.destinations.split(',')[0];
        return `landscape ${location}`;
    }
    return booking.details.aiHint || 'travel image';
}

export default function TripsPage() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  useEffect(() => {
    if (user) {
        setIsLoading(true);
        const userDocRef = doc(db, "users", user.uid);
        const unsubscribe = onSnapshot(userDocRef, (doc) => {
            if (doc.exists()) {
                const userData = doc.data() as UserProfile;
                const sortedTrips = (userData.bookings || []).sort((a, b) => new Date(b.bookingDate).getTime() - new Date(a.bookingDate).getTime());
                setTrips(sortedTrips);
            }
            setIsLoading(false);
        }, (error) => {
            const permissionError = new FirestorePermissionError({ path: userDocRef.path, operation: 'get' });
            errorEmitter.emit('permission-error', permissionError);
            setIsLoading(false);
        });

        // Cleanup subscription on unmount
        return () => unsubscribe();
    } else {
        // If there's no user, we are not loading.
        setTrips([]);
        setIsLoading(false);
    }
  }, [user]);

  if (isLoading) {
    return (
        <div className="flex items-center justify-center h-full">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    )
  }


  return (
    <>
      <div className="flex items-center justify-between">
        <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">My Trips</h1>
            <p className="text-muted-foreground">
                All your adventures, past, present, and future.
            </p>
        </div>
        <Link href="/plan">
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Plan a New Trip
          </Button>
        </Link>
      </div>
      
      {trips.length === 0 ? (
        <div className="text-center py-20">
            <Ticket className="mx-auto h-16 w-16 text-muted-foreground" />
            <h2 className="mt-6 text-xl font-semibold">No Trips Booked Yet</h2>
            <p className="mt-2 text-muted-foreground">Your future adventures will appear here once you book them.</p>
            <Button asChild className="mt-6">
                <Link href="/bookings">Start Booking</Link>
            </Button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-6">
            {trips.filter(trip => getTripImage(trip)).map((trip) => (
            <Card key={trip.id} className="flex flex-col">
                <div className="relative h-48 w-full">
                    <Image
                        src={getTripImage(trip)}
                        alt={getTripTitle(trip)}
                        layout="fill"
                        objectFit="cover"
                        className="rounded-t-lg"
                        data-ai-hint={getTripAiHint(trip)}
                    />
                    <Badge 
                        variant={trip.status === "Confirmed" ? "default" : trip.status === 'Planned' ? 'secondary' : 'outline'}
                        className="absolute top-3 right-3"
                    >
                        {trip.status}
                    </Badge>
                </div>
                <CardHeader>
                <CardTitle className="font-headline">{getTripTitle(trip)}</CardTitle>
                <CardDescription>{getTripDates(trip)}</CardDescription>
                </CardHeader>
                <CardContent className="flex-grow">
                
                </CardContent>
                <CardFooter>
                <Button asChild className="w-full">
                    <Link href={`/trips/${trip.id}`}>View Details</Link>
                </Button>
                </CardFooter>
            </Card>
            ))}
            <Card className="flex flex-col items-center justify-center border-2 border-dashed bg-muted/50 hover:bg-muted/80 transition-colors">
                <CardHeader className="text-center">
                <CardTitle className="font-headline">Ready for More?</CardTitle>
                <CardDescription>Your next journey awaits.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Link href="/plan">
                    <Button size="lg" variant="outline">
                        <PlusCircle className="mr-2 h-5 w-5" />
                        Plan a Trip
                    </Button>
                    </Link>
                </CardContent>
            </Card>
        </div>
      )}
    </>
  );
}
