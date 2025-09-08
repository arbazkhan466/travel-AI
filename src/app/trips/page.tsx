import Link from "next/link";
import Image from "next/image";
import { PlusCircle } from "lucide-react";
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

const trips = [
  {
    id: 1,
    title: "Parisian Dreams",
    destination: "Paris, France",
    dates: "Oct 15 - Oct 22, 2024",
    status: "Completed",
    image: "https://picsum.photos/600/400?random=4",
    aiHint: "paris eiffel tower",
  },
  {
    id: 2,
    title: "Tokyo Tech & Tradition",
    destination: "Tokyo, Japan",
    dates: "Dec 01 - Dec 10, 2024",
    status: "Upcoming",
    image: "https://picsum.photos/600/400?random=5",
    aiHint: "tokyo street",
  },
  {
    id: 3,
    title: "New Zealand Adventure",
    destination: "South Island, NZ",
    dates: "Feb 05 - Feb 20, 2025",
    status: "Upcoming",
    image: "https://picsum.photos/600/400?random=6",
    aiHint: "new zealand mountains",
  },
  {
    id: 4,
    title: "Summer in Santorini",
    destination: "Santorini, Greece",
    dates: "Jul 20 - Jul 27, 2024",
    status: "Past",
    image: "https://picsum.photos/600/400?random=7",
    aiHint: "santorini greece",
  },
];

export default function TripsPage() {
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
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-6">
        {trips.map((trip) => (
          <Card key={trip.id} className="flex flex-col">
             <div className="relative h-48 w-full">
                <Image
                    src={trip.image}
                    alt={trip.title}
                    layout="fill"
                    objectFit="cover"
                    className="rounded-t-lg"
                    data-ai-hint={trip.aiHint}
                />
                 <Badge 
                    variant={trip.status === "Upcoming" ? "default" : "secondary"}
                    className="absolute top-3 right-3"
                >
                    {trip.status}
                </Badge>
            </div>
            <CardHeader>
              <CardTitle className="font-headline">{trip.title}</CardTitle>
              <CardDescription>{trip.destination} | {trip.dates}</CardDescription>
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
    </>
  );
}
