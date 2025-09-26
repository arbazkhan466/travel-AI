
'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Phone,
  Share2,
  MapPin,
  Loader2,
  HeartPulse,
  Hospital,
  Shield,
  HelpCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  getHealthAndFirstAidSuggestions,
  HealthAndFirstAidSuggestionsOutput,
} from '@/ai/flows/get-health-and-first-aid-suggestions';

export default function SOSPage() {
  const { toast } = useToast();
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [situation, setSituation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] =
    useState<HealthAndFirstAidSuggestionsOutput | null>(null);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setLocationError(null);
        },
        (error) => {
          setLocationError(error.message);
          toast({
            variant: 'destructive',
            title: 'Location Error',
            description:
              'Could not get your location. Please enable location services.',
          });
        },
        { enableHighAccuracy: true }
      );
    } else {
      setLocationError('Geolocation is not supported by this browser.');
    }
  }, [toast]);

  const handleGetHelp = async () => {
    if (!location) {
      toast({
        variant: 'destructive',
        title: 'Location not available',
        description: 'Cannot get help without your location.',
      });
      return;
    }
    setIsLoading(true);
    setSuggestions(null);
    try {
      const result = await getHealthAndFirstAidSuggestions({
        location: `${location.latitude}, ${location.longitude}`,
        healthCondition: situation,
      });
      setSuggestions(result);
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'AI Error',
        description: 'Could not get AI-powered suggestions.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleShareLocation = async () => {
    if (location && navigator.share) {
      try {
        await navigator.share({
          title: 'My Emergency Location',
          text: `I'm in an emergency situation. My current location is: https://www.google.com/maps?q=${location.latitude},${location.longitude}`,
        });
      } catch (error) {
        // The user canceled the share action, so we don't need to show an error.
        // We'll just log it to the console for debugging purposes.
        console.log('Share action was cancelled or failed.', error);
      }
    } else {
      toast({
        variant: 'destructive',
        title: 'Share Failed',
        description: 'Could not share your location. Your browser may not support this feature.',
      });
    }
  };

  return (
    <div className="container mx-auto max-w-4xl py-8">
      <div className="text-center">
        <Shield className="mx-auto h-16 w-16 text-red-500" />
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-red-500 font-headline">
          SOS Emergency Assistance
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Stay calm. Help is on the way. Use the tools below immediately.
        </p>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl">
            <MapPin /> Your Current Location
          </CardTitle>
          <CardDescription>
            This is your live location. Share it with emergency contacts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {location ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-lg bg-muted p-4">
              <div className="font-mono text-lg">
                Lat: {location.latitude.toFixed(6)}, Lon:{' '}
                {location.longitude.toFixed(6)}
              </div>
              <Button onClick={handleShareLocation} size="lg">
                <Share2 className="mr-2 h-5 w-5" /> Share My Location
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-center rounded-lg bg-muted p-8 text-muted-foreground">
              {locationError ? (
                <p>{locationError}</p>
              ) : (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <p>Acquiring your location...</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-2xl flex items-center gap-2">
            <HeartPulse /> AI-Powered First Aid
          </CardTitle>
          <CardDescription>
            Describe your situation to get immediate first-aid guidance from our
            AI.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="situation">Describe your situation (optional)</Label>
            <Textarea
              id="situation"
              value={situation}
              onChange={(e) => setSituation(e.target.value)}
              placeholder="e.g., I fell and twisted my ankle. It's swelling."
            />
          </div>
          <Button
            onClick={handleGetHelp}
            disabled={!location || isLoading}
            size="lg"
            className="w-full"
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <HelpCircle className="mr-2 h-5 w-5" />
            )}
            Get AI Suggestions
          </Button>
        </CardContent>
      </Card>

      {suggestions && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl text-blue-500">
                <Hospital /> Nearby Hospitals
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {suggestions.nearbyHospitals.map((h, i) => (
                  <li
                    key={i}
                    className="rounded-md border bg-background p-3 text-sm"
                  >
                    {h}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl text-green-500">
                <HeartPulse /> First Aid Tips
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap font-body text-sm">
                {suggestions.firstAidTips}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <a href="tel:911">
          <Button
            variant="destructive"
            className="h-24 w-full text-2xl font-bold"
          >
            <Phone className="mr-4 h-8 w-8" /> Call Emergency Services (911)
          </Button>
        </a>
        <a href="tel:112">
            <Button
                variant="destructive"
                className="h-24 w-full text-2xl font-bold"
            >
                <Phone className="mr-4 h-8 w-8" /> Call Global Emergency (112)
            </Button>
        </a>
      </div>
    </div>
  );
}
