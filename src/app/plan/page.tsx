'use client';

import { useState } from 'react';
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
import { Bot, Loader2, Mic } from 'lucide-react';

export default function PlanPage() {
  const [itineraryResult, setItineraryResult] = useState('');
  const [interactivePlanResult, setInteractivePlanResult] = useState('');
  const [voiceCommandResult, setVoiceCommandResult] = useState('');
  
  const [isLoadingItinerary, setIsLoadingItinerary] = useState(false);
  const [isLoadingInteractive, setIsLoadingInteractive] = useState(false);
  const [isLoadingVoice, setIsLoadingVoice] = useState(false);

  async function handleItinerarySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoadingItinerary(true);
    setItineraryResult('');
    const formData = new FormData(event.currentTarget);
    const result = await generatePersonalizedItinerary({
      destination: formData.get('destination') as string,
      preferences: formData.get('preferences') as string,
      duration: Number(formData.get('duration')),
    });
    setItineraryResult(result.itinerary);
    setIsLoadingItinerary(false);
  }

  async function handleInteractivePlanSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoadingInteractive(true);
    setInteractivePlanResult('');
    const formData = new FormData(event.currentTarget);
    const result = await generateInteractiveTravelPlan({
      destination: formData.get('destination-interactive') as string,
      duration: Number(formData.get('duration-interactive')),
      interests: formData.get('interests-interactive') as string,
      budget: formData.get('budget-interactive') as string,
    });
    setInteractivePlanResult(result.plan);
    setIsLoadingInteractive(false);
  }

  async function handleVoiceCommandSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoadingVoice(true);
    setVoiceCommandResult('');
    const formData = new FormData(event.currentTarget);
    const result = await planTripWithVoiceCommands({
      voiceCommand: formData.get('voice-command') as string,
    });
    setVoiceCommandResult(result.itinerary);
    setIsLoadingVoice(false);
  }
  
  const ResultDisplay = ({ isLoading, result }: { isLoading: boolean; result: string }) => (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-headline">
          <Bot /> AI Generated Plan
        </CardTitle>
        <CardDescription>Here's what the AI came up with based on your input.</CardDescription>
      </CardHeader>
      <CardContent className="min-h-[100px]">
        {isLoading ? (
          <div className="flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <pre className="whitespace-pre-wrap font-body text-sm">{result || "Your result will appear here."}</pre>
        )}
      </CardContent>
    </Card>
  );

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight font-headline">Plan Your Next Adventure</h1>
      <p className="text-muted-foreground">Use our AI tools to craft the perfect trip.</p>
      
      <Tabs defaultValue="itinerary" className="w-full mt-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="itinerary">Personalized Itinerary</TabsTrigger>
          <TabsTrigger value="interactive">Interactive Plan</TabsTrigger>
          <TabsTrigger value="voice">Voice Command</TabsTrigger>
        </TabsList>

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
                <Button type="submit" disabled={isLoadingItinerary}>
                  {isLoadingItinerary && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Generate Itinerary
                </Button>
              </CardFooter>
            </form>
          </Card>
          <ResultDisplay isLoading={isLoadingItinerary} result={itineraryResult} />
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
                <Button type="submit" disabled={isLoadingInteractive}>
                  {isLoadingInteractive && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Generate Interactive Plan
                </Button>
              </CardFooter>
            </form>
          </Card>
          <ResultDisplay isLoading={isLoadingInteractive} result={interactivePlanResult} />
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
                <Button type="submit" disabled={isLoadingVoice}>
                 {isLoadingVoice && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Process Command
                </Button>
              </CardFooter>
            </form>
          </Card>
          <ResultDisplay isLoading={isLoadingVoice} result={voiceCommandResult} />
        </TabsContent>
      </Tabs>
    </>
  );
}
