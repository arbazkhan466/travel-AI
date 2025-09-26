
'use client';

import { useState, useEffect, useRef } from 'react';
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
import { ArrowRightLeft, Bot, Camera, Compass, Loader2, Send, Navigation, AlertCircle, LocateFixed, WifiOff } from 'lucide-react';
import { getHealthAndFirstAidSuggestions, HealthAndFirstAidSuggestionsOutput } from '@/ai/flows/get-health-and-first-aid-suggestions';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const ARNavigation = () => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const { toast } = useToast();
    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const [isArNavOpen, setIsArNavOpen] = useState(false);
    
    // Location State
    const [location, setLocation] = useState<{latitude: number; longitude: number} | null>(null);
    const [locationError, setLocationError] = useState<string | null>(null);

    // Simulated Navigation State
    const [distance, setDistance] = useState(250);
    const [direction, setDirection] = useState('N');

    useEffect(() => {
        if (isArNavOpen) {
            // --- Request Camera Permission ---
            const getCameraPermission = async () => {
              try {
                const stream = await navigator.mediaDevices.getUserMedia({video: true});
                setHasCameraPermission(true);

                if (videoRef.current) {
                  videoRef.current.srcObject = stream;
                }
              } catch (error) {
                console.error('Error accessing camera:', error);
                setHasCameraPermission(false);
                toast({
                  variant: 'destructive',
                  title: 'Camera Access Denied',
                  description: 'Please enable camera permissions in your browser settings to use this app.',
                });
              }
            };

            getCameraPermission();

            // --- Request Location Permission & Watch Position ---
            if (!navigator.geolocation) {
                setLocationError("Geolocation is not supported by your browser.");
                return;
            }

            const watchId = navigator.geolocation.watchPosition(
                (position) => {
                    setLocation({
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                    });
                    setLocationError(null);
                },
                (error) => {
                    setLocationError(error.message);
                    setLocation(null);
                },
                { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
            );

            // Cleanup function
            return () => {
                 navigator.geolocation.clearWatch(watchId);
                 // Stop camera stream when dialog is closed
                if (videoRef.current && videoRef.current.srcObject) {
                    const stream = videoRef.current.srcObject as MediaStream;
                    stream.getTracks().forEach(track => track.stop());
                    videoRef.current.srcObject = null;
                }
            };
        }
    }, [isArNavOpen, toast]);

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if(isArNavOpen && hasCameraPermission) {
            // This interval simulates the destination getting closer
            interval = setInterval(() => {
                setDistance(d => Math.max(0, d - (Math.random() * 5)));
                const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
                setDirection(directions[Math.floor(Math.random() * directions.length)]);
            }, 1500);
        }
        return () => {
            if(interval) clearInterval(interval);
        };
    }, [isArNavOpen, hasCameraPermission]);

    return (
        <Dialog open={isArNavOpen} onOpenChange={setIsArNavOpen}>
            <DialogTrigger asChild>
                <Button size="lg">Launch AR Navigation</Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl h-[80vh] flex flex-col bg-black border-white/20 text-white">
                <DialogHeader>
                    <DialogTitle className="font-headline text-2xl text-white">AR Navigation</DialogTitle>
                    <DialogDescription className="text-white/70">Point your device to see navigation overlays.</DialogDescription>
                </DialogHeader>
                <div className="flex-1 relative rounded-lg overflow-hidden">
                    <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted />
                    
                     {hasCameraPermission === false && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                           <Alert variant="destructive" className="max-w-sm">
                              <AlertCircle className="h-4 w-4" />
                              <AlertTitle>Camera Access Denied</AlertTitle>
                              <AlertDescription>
                                Please enable camera permissions in your browser to use AR Navigation.
                              </AlertDescription>
                            </Alert>
                        </div>
                    )}
                    
                    {hasCameraPermission && (
                        <>
                            {/* Compass */}
                            <div className="absolute top-4 left-4 w-24 h-24 bg-black/50 rounded-full flex items-center justify-center text-white font-bold text-3xl border-2 border-white/50">
                               <Compass className="absolute h-20 w-20 opacity-20" />
                               <span style={{ transform: `rotate(${-45}deg)` }} className="transition-transform duration-500">{direction}</span>
                            </div>

                             {/* Location Display */}
                            <div className="absolute top-4 right-4 bg-black/50 p-2 rounded-lg text-xs border border-white/20">
                                {location ? (
                                    <>
                                        <div className="flex items-center gap-2 text-green-400">
                                            <LocateFixed className="h-4 w-4" /> <span>GPS Lock</span>
                                        </div>
                                        <p>Lat: {location.latitude.toFixed(4)}</p>
                                        <p>Lon: {location.longitude.toFixed(4)}</p>
                                    </>
                                ) : locationError ? (
                                    <div className="flex items-center gap-2 text-red-400">
                                         <WifiOff className="h-4 w-4" /> <span>GPS Error</span>
                                    </div>
                                ) : (
                                     <div className="flex items-center gap-2">
                                         <Loader2 className="h-4 w-4 animate-spin" /> <span>Acquiring...</span>
                                    </div>
                                )}
                            </div>
                            
                            {/* Destination Info */}
                            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-11/12 bg-black/60 backdrop-blur-md p-4 rounded-lg text-center border border-white/20">
                                <h3 className="text-lg font-bold font-headline">Eiffel Tower</h3>
                                <p className="text-4xl font-light tracking-tighter my-2">{distance.toFixed(0)}m</p>
                                <div className="flex items-center justify-center gap-2 text-primary">
                                    <Navigation className="h-5 w-5" />
                                    <span>Head North-West</span>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}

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
      
      <Tabs defaultValue="ar" className="w-full mt-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="ar">AR Navigation</TabsTrigger>
          <TabsTrigger value="converter">Currency Converter</TabsTrigger>
          <TabsTrigger value="translator">Translator</TabsTrigger>
          <TabsTrigger value="health">Health Assist</TabsTrigger>
          <TabsTrigger value="personal-ai">Personal AI</TabsTrigger>
        </TabsList>
        
        <TabsContent value="ar">
            <Card className="text-center">
                <CardHeader>
                    <CardTitle className="font-headline">AR Navigation</CardTitle>
                    <CardDescription>Navigate the world like never before. Point your device's camera at your surroundings to start augmented reality navigation.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col items-center justify-center space-y-4 p-10">
                    <Navigation className="h-24 w-24 text-muted-foreground" />
                    <p className="max-w-xs text-muted-foreground">Get live directions overlaid on your camera view. Perfect for walking in unfamiliar cities.</p>
                    <ARNavigation />
                </CardContent>
            </Card>
        </TabsContent>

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

