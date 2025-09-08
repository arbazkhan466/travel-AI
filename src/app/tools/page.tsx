'use client';

import { useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { ArrowRightLeft, Bot, Camera, Loader2, Send } from 'lucide-react';
import { getHealthAndFirstAidSuggestions, HealthAndFirstAidSuggestionsOutput } from '@/ai/flows/get-health-and-first-aid-suggestions';

export default function ToolsPage() {
    const [healthResult, setHealthResult] = useState<HealthAndFirstAidSuggestionsOutput | null>(null);
    const [isLoadingHealth, setIsLoadingHealth] = useState(false);
    
    async function handleHealthSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsLoadingHealth(true);
        setHealthResult(null);
        const formData = new FormData(event.currentTarget);
        const result = await getHealthAndFirstAidSuggestions({
        location: formData.get('location') as string,
        healthCondition: formData.get('condition') as string,
        });
        setHealthResult(result);
        setIsLoadingHealth(false);
    }

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight font-headline">Traveler's Toolkit</h1>
      <p className="text-muted-foreground">Essential tools for a seamless journey.</p>
      
      <Tabs defaultValue="converter" className="w-full mt-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="converter">Currency Converter</TabsTrigger>
          <TabsTrigger value="translator">Translator</TabsTrigger>
          <TabsTrigger value="health">Health Assist</TabsTrigger>
          <TabsTrigger value="ar">AR Navigation</TabsTrigger>
          <TabsTrigger value="personal-ai">Personal AI</TabsTrigger>
        </TabsList>

        <TabsContent value="converter">
          <Card>
            <CardHeader>
              <CardTitle>Live Currency Converter</CardTitle>
              <CardDescription>Real-time exchange rates for your travel budgeting.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4 items-end">
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount</Label>
                  <Input id="amount" type="number" placeholder="100" />
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="from-currency">From</Label>
                  <Select defaultValue="usd">
                    <SelectTrigger id="from-currency">
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="usd">USD - United States Dollar</SelectItem>
                      <SelectItem value="eur">EUR - Euro</SelectItem>
                      <SelectItem value="jpy">JPY - Japanese Yen</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-center">
                  <Button variant="ghost" size="icon"><ArrowRightLeft className="h-5 w-5"/></Button>
              </div>
               <div className="grid md:grid-cols-2 gap-4 items-end">
                <div className="space-y-2">
                  <Label htmlFor="converted-amount">Converted Amount</Label>
                  <Input id="converted-amount" readOnly value="85.50" />
                </div>
                 <div className="space-y-2">
                  <Label htmlFor="to-currency">To</Label>
                  <Select defaultValue="eur">
                    <SelectTrigger id="to-currency">
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="usd">USD - United States Dollar</SelectItem>
                      <SelectItem value="eur">EUR - Euro</SelectItem>
                      <SelectItem value="jpy">JPY - Japanese Yen</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <p className="text-xs text-muted-foreground text-center pt-2">Disclaimer: Rates are for informational purposes only.</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="translator">
           <Card>
            <CardHeader>
              <CardTitle>Real-time Language Translator</CardTitle>
              <CardDescription>Break down language barriers wherever you go.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                    <Textarea placeholder="Enter text to translate..." />
                    <Textarea placeholder="Translation..." readOnly />
                </div>
                 <div className="flex justify-center items-center gap-4">
                  <Select defaultValue="en">
                    <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="fr">French</SelectItem>
                      <SelectItem value="es">Spanish</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="ghost" size="icon"><ArrowRightLeft className="h-5 w-5"/></Button>
                  <Select defaultValue="fr">
                    <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="fr">French</SelectItem>
                        <SelectItem value="es">Spanish</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                 <Button className="w-full">Translate</Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="health">
          <Card>
            <CardHeader>
              <CardTitle>AI Health & First Aid</CardTitle>
              <CardDescription>Get suggestions for nearby hospitals and first aid tips.</CardDescription>
            </CardHeader>
            <form onSubmit={handleHealthSubmit}>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="location">Your Location</Label>
                  <Input id="location" name="location" placeholder="e.g., Downtown Bangkok" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="condition">Health Condition (optional)</Label>
                  <Textarea id="condition" name="condition" placeholder="e.g., Twisted my ankle while walking" />
                </div>
                 <Button type="submit" disabled={isLoadingHealth}>
                    {isLoadingHealth && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Get Suggestions
                </Button>
              </CardContent>
            </form>
          </Card>
            {isLoadingHealth && <div className="flex items-center justify-center p-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}
            {healthResult && (
                <Card className="mt-6">
                    <CardHeader><CardTitle className="font-headline flex items-center gap-2"><Bot/> AI Health Suggestions</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <h3 className="font-semibold">Nearby Hospitals</h3>
                            <ul className="list-disc list-inside text-sm">
                                {healthResult.nearbyHospitals.map((h, i) => <li key={i}>{h}</li>)}
                            </ul>
                        </div>
                        <div>
                            <h3 className="font-semibold">First Aid Tips</h3>
                            <p className="text-sm whitespace-pre-wrap font-body">{healthResult.firstAidTips}</p>
                        </div>
                    </CardContent>
                </Card>
            )}
        </TabsContent>

        <TabsContent value="ar">
            <Card className="text-center">
                <CardHeader>
                    <CardTitle className="font-headline">AR Navigation</CardTitle>
                    <CardDescription>Navigate the world like never before.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col items-center justify-center space-y-4 p-10">
                    <Camera className="h-24 w-24 text-muted-foreground" />
                    <p className="max-w-xs text-muted-foreground">Point your device's camera at your surroundings to start augmented reality navigation.</p>
                    <Button size="lg">Launch AR Navigation</Button>
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="personal-ai">
            <Card className="h-[600px] flex flex-col">
                <CardHeader>
                    <CardTitle className="font-headline flex items-center gap-2">
                        <Bot /> Your Personal AI Companion
                    </CardTitle>
                    <CardDescription>Chat about anything! Ask for travel advice, random facts, or just say hello.</CardDescription>
                </CardHeader>
                <CardContent className="flex-grow overflow-y-auto space-y-4">
                  {/* Chat messages will go here */}
                   <div className="flex items-start gap-3">
                        <div className="p-3 rounded-lg bg-muted">
                            <p className="text-sm">Hello! How can I help you plan your next adventure today?</p>
                        </div>
                   </div>
                   <div className="flex items-start gap-3 justify-end">
                        <div className="p-3 rounded-lg bg-primary text-primary-foreground">
                            <p className="text-sm">Tell me a fun fact about Japan.</p>
                        </div>
                   </div>
                </CardContent>
                <CardFooter className="border-t pt-6">
                    <div className="relative w-full">
                        <Textarea placeholder="Type your message..." className="pr-16" />
                        <Button size="icon" className="absolute right-2 top-1/2 -translate-y-1/2">
                            <Send className="h-5 w-5" />
                        </Button>
                    </div>
                </CardFooter>
            </Card>
        </TabsContent>

      </Tabs>
    </>
  );
}
