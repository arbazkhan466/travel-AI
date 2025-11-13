'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { generatePersonalizedItinerary } from '@/ai/flows/generate-personalized-itinerary';
import { generateInteractiveTravelPlan } from '@/ai/flows/generate-interactive-travel-plan';
import { planTripWithVoiceCommands } from '@/ai/flows/plan-trip-with-voice-commands';
import { generateDetailedTripPlan } from '@/ai/flows/generate-detailed-trip-plan';
import { Bot, Loader2, Mic, Save, Map, RefreshCw, Navigation, ExternalLink, Plane, Hotel, Bus, Car, Utensils, Bike } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { doc, updateDoc, arrayUnion, setDoc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { DatePicker } from '@/components/ui/date-picker';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import Image from 'next/image';

// Helper function to safely extract destination from various plan structures
const getDestinationFromPlan = (plan: any): string => {
    if (!plan || !plan.details) return 'world';
    const details = plan.details;
    if (details.destination) return details.destination;
    if (details.destinations) return details.destinations.split(',')[0];
    if (details['destination-interactive']) return details['destination-interactive'];
    // Fallback for voice command
    if (details.voiceCommand) {
        const command = details.voiceCommand.toLowerCase();
        const keywords = [' to ', ' for ', ' in '];
        for (const keyword of keywords) {
            if (command.includes(keyword)) {
                const parts = command.split(keyword);
                if (parts.length > 1) {
                    // Take the word after the keyword, removing potential trailing noise
                    return parts[1].split(' ')[0].replace(/[^a-zA-Z\s]/g, '');
                }
            }
        }
    }
    return 'travel';
}

type GeneratorFunction = (input: any) => Promise<{ itinerary?: string; plan?: string }>;

const BookingShortcuts = ({ destination }: { destination: string }) => {
  const bookingLinks = [
    { label: 'Flights', icon: Plane, url: `https://www.makemytrip.com/flights/` },
    { label: 'Hotels', icon: Hotel, url: `https://www.booking.com/searchresults.html?ss=${destination}` },
    { label: 'Buses', icon: Bus, url: `https://www.redbus.in` },
    { label: 'Cabs', icon: Car, url: `https://m.uber.com` },
    { label: 'Restaurants', icon: Utensils, url: `https://www.google.com/maps/search/${destination}+restaurants` },
    { label: 'Bikes', icon: Bike, url: `https://www.rapido.bike` },
  ];

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="font-headline">Book Your Essentials</CardTitle>
        <CardDescription>Quick links to book everything you need for your trip to {destination}.</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {bookingLinks.map(({ label, icon: Icon, url }) => (
          <a key={label} href={url} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" className="w-full h-20 flex-col gap-2 text-base">
              <Icon className="h-6 w-6" />
              <span>{label}</span>
            </Button>
          </a>
        ))}
      </CardContent>
    </Card>
  );
};


export default function PlanPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [itineraryResult, setItineraryResult] = useState('');
  const [interactivePlanResult, setInteractivePlanResult] = useState('');
  const [voiceCommandResult, setVoiceCommandResult] = useState('');
  const [detailedPlanResult, setDetailedPlanResult] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [currentPlan, setCurrentPlan] = useState<any>(null);
  const [editedPlan, setEditedPlan] = useState('');
  const [lastRequest, setLastRequest] = useState<{ generator: GeneratorFunction; input: any } | null>(null);

  useEffect(() => {
    if (detailedPlanResult) setEditedPlan(detailedPlanResult);
  }, [detailedPlanResult]);

  useEffect(() => {
    if (itineraryResult) setEditedPlan(itineraryResult);
  }, [itineraryResult]);

  useEffect(() => {
    if (interactivePlanResult) setEditedPlan(interactivePlanResult);
  }, [interactivePlanResult]);
  
  useEffect(() => {
    if (voiceCommandResult) setEditedPlan(voiceCommandResult);
  }, [voiceCommandResult]);


  async function handleItinerarySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setItineraryResult('');
    setEditedPlan('');
    setCurrentPlan(null);
    const formData = new FormData(event.currentTarget);
    const input = {
      destination: formData.get('destination') as string,
      preferences: formData.get('preferences') as string,
      duration: Number(formData.get('duration')),
    };
    setLastRequest({ generator: generatePersonalizedItinerary, input });
    const result = await generatePersonalizedItinerary(input);
    setItineraryResult(result.itinerary);
    setCurrentPlan({ type: 'plan', details: { ...input, itinerary: result.itinerary }, name: `Trip to ${input.destination}` });
    setIsLoading(false);
  }

  async function handleInteractivePlanSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setInteractivePlanResult('');
    setEditedPlan('');
    setCurrentPlan(null);
    const formData = new FormData(event.currentTarget);
     const input = {
      destination: formData.get('destination-interactive') as string,
      duration: Number(formData.get('duration-interactive')),
      interests: formData.get('interests-interactive') as string,
      budget: formData.get('budget-interactive') as string,
    };
    setLastRequest({ generator: generateInteractiveTravelPlan, input });
    const result = await generateInteractiveTravelPlan(input);
    setInteractivePlanResult(result.plan);
    setCurrentPlan({ type: 'plan', details: { ...input, plan: result.plan, 'destination-interactive': input.destination }, name: `Interactive plan for ${input.destination}` });
    setIsLoading(false);
  }

  async function handleVoiceCommandSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setVoiceCommandResult('');
    setEditedPlan('');
    setCurrentPlan(null);
    const formData = new FormData(event.currentTarget);
    const command = formData.get('voice-command') as string;
    const input = {
      voiceCommand: command,
    };
    setLastRequest({ generator: planTripWithVoiceCommands, input });
    const result = await planTripWithVoiceCommands(input);
    setVoiceCommandResult(result.itinerary);
    setCurrentPlan({ type: 'plan', details: { ...input, itinerary: result.itinerary }, name: `Voice-command trip` });
    setIsLoading(false);
  }

  async function handleDetailedPlanSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setDetailedPlanResult('');
    setEditedPlan('');
    setCurrentPlan(null);

    const formData = new FormData(event.currentTarget);
    const destinations = formData.get('destinations') as string;
    const input = {
      fromLocation: formData.get('fromLocation') as string,
      destinations: destinations,
      startDate: formData.get('startDate') as string,
      endDate: formData.get('endDate') as string,
      budget: formData.get('budget') as string,
      travelType: formData.get('travelType') as 'public transport' | 'personal vehicle',
      numberOfMembers: Number(formData.get('numberOfMembers')),
      transport: formData.get('transport') as string,
      vegetarian: formData.get('vegetarian') as 'Yes' | 'No',
      emergencyContact: formData.get('emergencyContact') as string,
      hobbies: formData.get('hobbies') as string,
    };
    setLastRequest({ generator: generateDetailedTripPlan, input });
    const result = await generateDetailedTripPlan(input);
    setDetailedPlanResult(result.plan);
    setCurrentPlan({ type: 'plan', details: { ...input, plan: result.plan }, name: `Detailed plan for ${destinations.split(',')[0]}` });
    setIsLoading(false);
  }

  const handleRegenerate = async () => {
    if (!lastRequest) return;
    setIsLoading(true);
    setEditedPlan('');
    setItineraryResult('');
    setInteractivePlanResult('');
    setVoiceCommandResult('');
    setDetailedPlanResult('');

    const result = await lastRequest.generator(lastRequest.input);
    const planText = result.plan || result.itinerary || '';
    
    // Find which result to set based on the generator function name
    if (lastRequest.generator.name === 'generateDetailedTripPlan') {
        setDetailedPlanResult(planText);
    } else if (lastRequest.generator.name === 'generatePersonalizedItinerary') {
        setItineraryResult(planText);
    } else if (lastRequest.generator.name === 'generateInteractiveTravelPlan') {
        setInteractivePlanResult(planText);
    } else if (lastRequest.generator.name === 'planTripWithVoiceCommands') {
        setVoiceCommandResult(planText);
    }

    // Update current plan details
    setCurrentPlan((prev: any) => ({
      ...prev,
      details: { ...(prev?.details || {}), plan: planText, itinerary: planText },
    }));

    setIsLoading(false);
  };


  async function handleSavePlan() {
    if (!currentPlan || !user) {
      toast({ variant: 'destructive', title: 'Error', description: 'No plan to save or user not logged in.' });
      return;
    }
    setIsSaving(true);
    try {
      const userDocRef = doc(db, "users", user.uid);

      let updatedDetails = { ...currentPlan.details };

      if ('plan' in updatedDetails) {
        updatedDetails.plan = editedPlan;
      } else if ('itinerary' in updatedDetails) {
        updatedDetails.itinerary = editedPlan;
      }

      const planData = {
        id: `plan_${Date.now()}`,
        type: 'plan',
        name: currentPlan.name,
        details: updatedDetails,
        bookingDate: new Date().toISOString(),
        status: 'Planned'
      };
      
      const userDoc = await getDoc(userDocRef);
      
      if (!userDoc.exists()) {
        // If the user document doesn't exist, create it with the new plan.
        await setDoc(userDocRef, { bookings: [planData] });
      } else {
        // If it exists, update the bookings array.
        await updateDoc(userDocRef, {
            bookings: arrayUnion(planData)
        });
      }

      toast({ title: 'Plan Saved!', description: 'Your new trip plan has been saved to "My Trips".' });
    } catch (error) {
      console.error("Error saving plan:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not save your plan.' });
    } finally {
      setIsSaving(false);
    }
  }
  
  const ResultDisplay = ({ isLoading, result, plan }: { isLoading: boolean; result: string; plan: any }) => {
    const destination = getDestinationFromPlan(plan);
    const encodedDestination = encodeURIComponent(destination);
    const mapUrl = `https://maps.googleapis.com/maps/api/staticmap?center=${encodedDestination}&zoom=10&size=800x600&maptype=roadmap&markers=color:red%7Clabel:D%7C${encodedDestination}&key=${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}`;


    return (
        <div className="mt-6">
        {isLoading ? (
            <div className="flex items-center justify-center p-10">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        ) : result ? (
            <div className="grid md:grid-cols-2 gap-6 items-start">
              <div>
                <Card>
                    <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle className="flex items-center gap-2 font-headline">
                        <Bot /> AI Generated Plan
                        </CardTitle>
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" onClick={handleRegenerate} disabled={isLoading}>
                                <RefreshCw className="mr-2 h-4 w-4" />
                                Regenerate
                            </Button>
                            <Button size="sm" onClick={handleSavePlan} disabled={isSaving}>
                                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                Save Trip
                            </Button>
                        </div>
                    </div>
                    <CardDescription>Here's what the AI came up with. You can edit the plan below before saving.</CardDescription>
                    </CardHeader>
                    <CardContent>
                    <Textarea
                        value={editedPlan}
                        onChange={(e) => setEditedPlan(e.target.value)}
                        className="min-h-[400px] font-body text-sm"
                        placeholder="Your generated plan will appear here. Edit it as you like."
                    />
                    </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="font-headline flex items-center gap-2">
                            <Navigation /> Navigation & Maps
                        </CardTitle>
                        <CardDescription>Get directions and explore your destination.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        <a href={`https://www.google.com/maps/search/?api=1&query=${encodedDestination}`} target="_blank" rel="noopener noreferrer">
                          <Button className="w-full h-12 text-base bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 rounded-lg">
                            <Map className="mr-2"/> Open in Google Maps
                          </Button>
                        </a>
                        <div className="grid grid-cols-2 gap-3">
                           <a href={`https://www.google.com/maps/search/?api=1&query=${encodedDestination}+restaurants`} target="_blank" rel="noopener noreferrer"><Button variant="outline" className="w-full">Food Near Me</Button></a>
                           <a href={`https://www.google.com/maps/search/?api=1&query=${encodedDestination}+hotels`} target="_blank" rel="noopener noreferrer"><Button variant="outline" className="w-full">Hotels Near Me</Button></a>
                           <a href={`https://www.google.com/maps/search/?api=1&query=tourist+attractions+in+${encodedDestination}`} target="_blank" rel="noopener noreferrer"><Button variant="outline" className="w-full">Nearby Spots</Button></a>
                           <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodedDestination}`} target="_blank" rel="noopener noreferrer"><Button variant="outline" className="w-full">Start Navigation</Button></a>
                        </div>
                    </CardContent>
                </Card>
                <BookingShortcuts destination={destination} />
              </div>
            </div>
        ) : (
            <div className="text-center text-muted-foreground p-8">Your result will appear here.</div>
        )}
        </div>
    );
  };

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight font-headline">Plan Your Next Adventure</h1>
      <p className="text-muted-foreground">Use our AI tools to craft the perfect trip.</p>
      
      <Tabs defaultValue="detailed" className="w-full mt-4" onValueChange={() => {
        setCurrentPlan(null);
        setItineraryResult('');
        setInteractivePlanResult('');
        setVoiceCommandResult('');
        setDetailedPlanResult('');
        setEditedPlan('');
      }}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="detailed">Detailed Planner</TabsTrigger>
          <TabsTrigger value="itinerary">Personalized Itinerary</TabsTrigger>
          <TabsTrigger value="interactive">Interactive Plan</TabsTrigger>
          <TabsTrigger value="voice">Voice Command</TabsTrigger>
        </TabsList>

        <TabsContent value="detailed">
           <Card>
            <CardHeader>
              <CardTitle>AI Detailed Trip Planner</CardTitle>
              <CardDescription>Provide as much detail as possible for a hyper-personalized plan.</CardDescription>
            </CardHeader>
            <form onSubmit={handleDetailedPlanSubmit}>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="fromLocation">From Location</Label>
                        <Input id="fromLocation" name="fromLocation" placeholder="e.g., Mumbai, India" required />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="destinations">Destinations (comma-separated)</Label>
                        <Input id="destinations" name="destinations" placeholder="e.g., Paris, Rome, Amsterdam" required />
                    </div>
                </div>
                 <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Start Date</Label>
                        <DatePicker name="startDate" />
                    </div>
                     <div className="space-y-2">
                        <Label>End Date</Label>
                        <DatePicker name="endDate" />
                    </div>
                </div>
                 <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="budget">Budget</Label>
                        <Input id="budget" name="budget" placeholder="e.g., $2000 USD, Luxury" required />
                    </div>
                    <div className="space-y-2">
                        <Label>Travel Type</Label>
                        <RadioGroup name="travelType" defaultValue="public transport" className="flex items-center pt-2 gap-4">
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="public transport" id="public" />
                                <Label htmlFor="public">Public Transport</Label>
                            </div>
                             <div className="flex items-center space-x-2">
                                <RadioGroupItem value="personal vehicle" id="personal" />
                                <Label htmlFor="personal">Personal Vehicle</Label>
                            </div>
                        </RadioGroup>
                    </div>
                </div>
                 <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="numberOfMembers">Number of Members</Label>
                        <Input id="numberOfMembers" name="numberOfMembers" type="number" placeholder="e.g., 2" required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="transport">Transport Preferences</Label>
                        <Input id="transport" name="transport" placeholder="e.g., Prefer trains, window seats" />
                    </div>
                </div>
                 <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Vegetarian?</Label>
                         <Select name="vegetarian" defaultValue="No">
                            <SelectTrigger>
                                <SelectValue placeholder="Select an option" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Yes">Yes</SelectItem>
                                <SelectItem value="No">No</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="emergencyContact">Emergency Contact</Label>
                        <Input id="emergencyContact" name="emergencyContact" type="tel" placeholder="e.g., +1 123-456-7890" />
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="hobbies">Hobbies (comma-separated)</Label>
                    <Textarea id="hobbies" name="hobbies" placeholder="e.g., Photography, hiking, trying local food" />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Generate Detailed Plan
                </Button>
              </CardFooter>
            </form>
          </Card>
          <ResultDisplay isLoading={isLoading} result={detailedPlanResult} plan={currentPlan} />
        </TabsContent>
        
        <TabsContent value="itinerary">
          <Card>
            <CardHeader>
              <CardTitle>AI Itinerary Generator</CardTitle>
              <CardDescription>Tell us your travel style, and we'll create a custom itinerary just for you.</CardDescription>
            </CardHeader>
            <form onSubmit={handleItinerarySubmit}>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="destination">Destination</Label>
                    <Input id="destination" name="destination" placeholder="e.g., Paris, France" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="duration">Duration (days)</Label>
                    <Input id="duration" name="duration" type="number" placeholder="e.g., 7" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="preferences">Preferences & Interests</Label>
                  <Textarea id="preferences" name="preferences" placeholder="e.g., Interested in history, museums, casual dining, and photography. Budget-conscious." required />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Generate Itinerary
                </Button>
              </CardFooter>
            </form>
          </Card>
          <ResultDisplay isLoading={isLoading} result={itineraryResult} plan={currentPlan} />
        </TabsContent>
        
        <TabsContent value="interactive">
           <Card>
            <CardHeader>
              <CardTitle>AI Interactive Plan</CardTitle>
              <CardDescription>Get a rich, day-by-day plan with maps, weather suggestions, and hidden gems.</CardDescription>
            </CardHeader>
            <form onSubmit={handleInteractivePlanSubmit}>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="destination-interactive">Destination</Label>
                    <Input id="destination-interactive" name="destination-interactive" placeholder="e.g., Iceland" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="duration-interactive">Duration (days)</Label>
                    <Input id="duration-interactive" name="duration-interactive" type="number" placeholder="e.g., 10" required />
                  </div>
                   <div className="space-y-2">
                    <Label htmlFor="budget-interactive">Budget</Label>
                    <Input id="budget-interactive" name="budget-interactive" placeholder="e.g., Moderate" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="interests-interactive">Interests</Label>
                  <Textarea id="interests-interactive" name="interests-interactive" placeholder="e.g., hiking, northern lights, hot springs, photography" required />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Generate Interactive Plan
                </Button>
              </CardFooter>
            </form>
          </Card>
          <ResultDisplay isLoading={isLoading} result={interactivePlanResult} plan={currentPlan} />
        </TabsContent>
        
        <TabsContent value="voice">
          <Card>
            <CardHeader>
              <CardTitle>Plan with Voice</CardTitle>
              <CardDescription>Simply speak your mind. Our AI will handle the rest. (Type to simulate voice)</CardDescription>
            </CardHeader>
             <form onSubmit={handleVoiceCommandSubmit}>
              <CardContent className="space-y-2">
                <Label htmlFor="voice-command">Your Command</Label>
                <div className="relative">
                  <Textarea id="voice-command" name="voice-command" placeholder="e.g., 'Plan a 5-day trip to Costa Rica focusing on wildlife and beaches'" required className="pr-12" />
                  <Button type="button" size="icon" variant="ghost" className="absolute right-2 top-1/2 -translate-y-1/2">
                    <Mic className="h-5 w-5" />
                  </Button>
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" disabled={isLoading}>
                 {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Process Command
                </Button>
              </CardFooter>
            </form>
          </Card>
          <ResultDisplay isLoading={isLoading} result={voiceCommandResult} plan={currentPlan} />
        </TabsContent>
      </Tabs>
    </>
  );
}
