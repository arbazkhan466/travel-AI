
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/ui/date-picker';
import { Logo } from '@/components/icons';
import { Loader2, Mic, Users, DollarSign, Calendar, MapPin, Plane, Hotel, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';


export default function DashboardPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  async function handleQuickPlan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
        toast({
            variant: "destructive",
            title: "Please log in",
            description: "You need to be logged in to create an AI plan."
        });
        router.push("/login");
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
            // This is mock data for demonstration
            plan: `This is a mock AI-generated plan for ${destination}. A real implementation would call a Genkit flow.`
        }
    };

    try {
      // In a real app, this might be a call to a Genkit flow first,
      // but here we just create a mock plan and save it.
      const planDocRef = doc(db, `users/${user.uid}/plans`, planData.id);
      await setDoc(planDocRef, planData);
      
      toast({
        title: "Plan Created!",
        description: `Your new trip plan for ${destination} is ready.`,
      });
      // Redirect to the new plan page
      router.push(`/plan/${planData.id}`);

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


  if (isAuthLoading) {
    return (
        <div className="flex items-center justify-center h-screen w-full home-bg">
            <Loader2 className="h-10 w-10 animate-spin text-white" />
        </div>
    )
  }

  return (
    <div className="w-full min-h-screen home-bg text-white">
        <header className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10">
            <div className="flex items-center gap-2">
                <Logo className="h-8 w-8 text-white"/>
                <h1 className="text-xl font-bold font-headline">Let'sTravel</h1>
            </div>
            {user ? (
                 <Button asChild variant="outline" className="bg-white/10 border-white/20 hover:bg-white/20">
                    <Link href="/trips">My Trips</Link>
                </Button>
            ) : (
                <div className="flex gap-2">
                    <Button asChild variant="outline" className="bg-white/10 border-white/20 hover:bg-white/20">
                        <Link href="/login">Login</Link>
                    </Button>
                    <Button asChild>
                        <Link href="/signup">Sign Up</Link>
                    </Button>
                </div>
            )}
        </header>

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
      </div>
       <div className="fixed bottom-8 right-8 z-50">
            <Button size="icon" className="h-16 w-16 rounded-full shadow-lg bg-primary hover:bg-primary/80">
                <Mic className="h-8 w-8" />
            </Button>
        </div>
    </div>
  );
}
