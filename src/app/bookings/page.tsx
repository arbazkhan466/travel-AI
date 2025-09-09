
'use client'

import { useState } from "react";
import Image from "next/image";
import { Plane, Hotel, Car, Train, Bus, Bike, Utensils, Ticket, Sailboat, Package, MountainSnow, Search, Calendar, User, MapPin, TramFront, Star, Loader2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { handleBooking, HandleBookingOutput } from "@/ai/flows/handle-booking";

const bookingCategories = [
  { name: 'Flights', icon: Plane, content: 'flights' },
  { name: 'Hotels', icon: Hotel, content: 'hotels' },
  { name: 'Cars', icon: Car, content: 'cars' },
  { name: 'Trains', icon: Train, content: 'trains' },
  { name: 'Buses', icon: Bus, content: 'buses' },
  { name: 'Metro', icon: TramFront, content: 'metro' },
  { name: 'Bikes', icon: Bike, content: 'bikes' },
  { name: 'Restaurants', icon: Utensils, content: 'restaurants' },
  { name: 'Activities', icon: MountainSnow, content: 'activities' },
  { name: 'Packages', icon: Package, content: 'packages' },
];

const DatePicker = () => {
    const [date, setDate] = useState<Date>()
    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start text-left font-normal bg-white/10 border-white/20 hover:bg-white/20">
                    <Calendar className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : <span>Pick a date</span>}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
                <CalendarComponent
                    mode="single"
                    selected={date}
                    onSelect={setDate}
                    initialFocus
                />
            </PopoverContent>
        </Popover>
    )
}

export default function BookingsPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [results, setResults] = useState<HandleBookingOutput['results']>([]);

    async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsLoading(true);
        setResults([]);

        const formData = new FormData(event.currentTarget);
        const bookingType = formData.get('bookingType') as string;
        
        let searchParams: Record<string, any> = {};

        if (bookingType === 'hotels') {
            searchParams = {
                destination: formData.get('destination'),
                checkIn: formData.get('check-in'),
                checkOut: formData.get('check-out'),
                guests: formData.get('guests'),
                rooms: formData.get('rooms'),
            }
        }
        
        const response = await handleBooking({ bookingType, searchParams });
        setResults(response.results);
        setIsLoading(false);
    }

  return (
    <div className="text-white min-h-full explore-bg p-4 md:p-0">
      <div className="container mx-auto">
        <div className="text-center py-12">
            <h1 className="text-4xl md:text-5xl font-bold font-headline tracking-tight">Book Your Entire Trip</h1>
            <p className="text-lg md:text-xl text-white/80 mt-2">Flights, hotels, cars, and more. All in one place.</p>
        </div>

        <Card className="bg-white/5 border-white/10 backdrop-blur-sm shadow-2xl">
          <CardContent className="p-4 md:p-6">
            <Tabs defaultValue="flights" className="w-full">
              <TabsList className="grid w-full grid-cols-3 md:grid-cols-5 lg:grid-cols-10 bg-transparent p-0">
                {bookingCategories.map(({ name, icon: Icon, content }) => (
                  <TabsTrigger key={content} value={content} className="flex-col h-16 gap-1 text-white/70 data-[state=active]:bg-white/10 data-[state=active]:text-white data-[state=active]:shadow-inner rounded-md">
                    <Icon className="h-5 w-5" />
                    <span className="text-xs">{name}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
              
              <div className="mt-6">
                <TabsContent value="flights">
                    <form>
                       <input type="hidden" name="bookingType" value="flights" />
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>From</Label><Input placeholder="e.g. New York (JFK)" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>To</Label><Input placeholder="e.g. London (LHR)" className="bg-white/10 border-white/20" /></div>
                        </div>
                         <div className="grid md:grid-cols-3 gap-4">
                            <div className="space-y-2"><Label>Depart</Label><DatePicker /></div>
                            <div className="space-y-2"><Label>Return</Label><DatePicker /></div>
                            <div className="space-y-2"><Label>Passengers</Label><Input type="number" defaultValue={1} className="bg-white/10 border-white/20" /></div>
                        </div>
                        <Button type="submit" disabled className="mt-4 w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                            <Search className="mr-2 h-4 w-4" />
                            Search (Coming Soon)
                        </Button>
                    </form>
                </TabsContent>
                <TabsContent value="hotels">
                     <form onSubmit={handleSearch}>
                        <input type="hidden" name="bookingType" value="hotels" />
                        <div className="space-y-2"><Label>Destination</Label><Input name="destination" placeholder="e.g. Paris, France" className="bg-white/10 border-white/20" /></div>
                         <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Check-in</Label><DatePicker /></div>
                            <div className="space-y-2"><Label>Check-out</Label><DatePicker /></div>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Guests</Label><Input name="guests" type="number" defaultValue={2} className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>Rooms</Label><Input name="rooms" type="number" defaultValue={1} className="bg-white/10 border-white/20" /></div>
                        </div>
                         <Button type="submit" disabled={isLoading} className="mt-4 w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                            Search
                        </Button>
                    </form>
                </TabsContent>
                <TabsContent value="cars">
                     <form>
                        <input type="hidden" name="bookingType" value="cars" />
                        <div className="space-y-2"><Label>Pickup Location</Label><Input placeholder="e.g. Airport or City" className="bg-white/10 border-white/20" /></div>
                         <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Pickup Date</Label><DatePicker /></div>
                            <div className="space-y-2"><Label>Dropoff Date</Label><DatePicker /></div>
                        </div>
                        <Button type="submit" disabled className="mt-4 w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                            <Search className="mr-2 h-4 w-4" />
                            Search (Coming Soon)
                        </Button>
                    </form>
                </TabsContent>
                 <TabsContent value="metro">
                     <form>
                        <input type="hidden" name="bookingType" value="metro" />
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>From Station</Label><Input placeholder="e.g. Central Station" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>To Station</Label><Input placeholder="e.g. Museum Station" className="bg-white/10 border-white/20" /></div>
                        </div>
                         <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Date</Label><DatePicker /></div>
                            <div className="space-y-2">
                                <Label>Class</Label>
                                <Select>
                                    <SelectTrigger className="bg-white/10 border-white/20"><SelectValue placeholder="Select class" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="standard">Standard</SelectItem>
                                        <SelectItem value="premium">Premium</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <Button type="submit" disabled className="mt-4 w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                            <Search className="mr-2 h-4 w-4" />
                            Search (Coming Soon)
                        </Button>
                    </form>
                </TabsContent>
                 <TabsContent value="restaurants">
                     <form>
                        <input type="hidden" name="bookingType" value="restaurants" />
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>City or Area</Label><Input placeholder="e.g. Downtown Manhattan" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>Cuisine</Label><Input placeholder="e.g. Italian, Sushi" className="bg-white/10 border-white/20" /></div>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Date</Label><DatePicker /></div>
                            <div className="space-y-2"><Label>Number of Guests</Label><Input type="number" defaultValue={2} className="bg-white/10 border-white/20" /></div>
                        </div>
                        <Button type="submit" disabled className="mt-4 w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                            <Search className="mr-2 h-4 w-4" />
                            Search (Coming Soon)
                        </Button>
                    </form>
                </TabsContent>
                 {/* Add more TabsContent for other categories as needed */}
                 {['trains', 'buses', 'bikes', 'activities', 'packages'].map(category => (
                    <TabsContent key={category} value={category}>
                        <div className="text-center py-16">
                            <h3 className="text-xl font-semibold">Booking for {category.charAt(0).toUpperCase() + category.slice(1)}</h3>
                            <p className="text-white/60">This feature is coming soon. Stay tuned!</p>
                        </div>
                    </TabsContent>
                 ))}
              </div>
            </Tabs>
          </CardContent>
        </Card>
        
        {/* Results Section */}
        {isLoading && (
            <div className="flex justify-center items-center py-16">
                <Loader2 className="h-12 w-12 animate-spin text-white" />
            </div>
        )}
        
        {results.length > 0 && (
            <div className="mt-8">
                <h2 className="text-3xl font-bold font-headline mb-4">Search Results</h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {results.map((item, index) => {
                        // This is a type guard to check if the item is a hotel
                        if ('price' in item && 'rating' in item) {
                            return (
                                <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-sm text-white overflow-hidden">
                                    <div className="relative h-48 w-full">
                                        <Image src={item.imageUrl} alt={item.name} layout="fill" objectFit="cover" data-ai-hint={item.aiHint} />
                                    </div>
                                    <CardHeader>
                                        <CardTitle className="font-headline">{item.name}</CardTitle>
                                        <CardDescription className="text-white/80 flex items-center gap-2">
                                            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" /> {item.rating} / 5
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-xl font-bold mb-2">{item.price}</p>
                                        <div className="flex flex-wrap gap-2">
                                            {item.amenities.map(amenity => (
                                                <div key={amenity} className="text-xs border border-white/20 rounded-full px-2 py-1 bg-white/10">{amenity}</div>
                                            ))}
                                        </div>
                                    </CardContent>
                                    <div className="p-6 pt-0">
                                        <Button className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600">Book Now</Button>
                                    </div>
                                </Card>
                            )
                        }
                        return null;
                    })}
                </div>
            </div>
        )}

      </div>
    </div>
  );
}
