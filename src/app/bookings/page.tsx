
'use client'

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import { Plane, Hotel, Car, Train, Bus, Bike, Utensils, Ticket, Sailboat, Package, MountainSnow, Search, Calendar, User, MapPin, TramFront, Star, Loader2, Clock, Users, IndianRupee, Map, Tag, CircleDollarSign, CheckCircle } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { handleBooking, HandleBookingInput, HandleBookingOutput } from "@/ai/flows/handle-booking";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth.tsx";
import { db } from "@/lib/firebase/client";
import { doc, updateDoc, arrayUnion, setDoc, getDoc } from "firebase/firestore";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";

const bookingCategories = [
  { name: 'Flights', icon: Plane, content: 'flight' },
  { name: 'Hotels', icon: Hotel, content: 'hotel' },
  { name: 'Cars', icon: Car, content: 'car' },
  { name: 'Trains', icon: Train, content: 'train' },
  { name: 'Buses', icon: Bus, content: 'bus' },
  { name: 'Metro', icon: TramFront, content: 'metro' },
  { name: 'Bikes', icon: Bike, content: 'bike' },
  { name: 'Restaurants', icon: Utensils, content: 'restaurant' },
  { name: 'Activities', icon: MountainSnow, content: 'activities' },
  { name: 'Packages', icon: Package, content: 'packages' },
];

type BookingItem = HandleBookingOutput['results'][0];

const DatePicker = ({name}: {name?: string}) => {
    const [date, setDate] = useState<Date>()
    return (
      <>
        <input type="hidden" name={name} value={date ? format(date, "yyyy-MM-dd") : ""} />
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
      </>
    )
}

export default function BookingsPage() {
    const { user } = useAuth();
    const [isLoading, setIsLoading] = useState(false);
    const [results, setResults] = useState<HandleBookingOutput['results']>([]);
    const [activeTab, setActiveTab] = useState<string>('flight');
    const { toast } = useToast();
    const [currency, setCurrency] = useState<string>('INR');
    const [priceRange, setPriceRange] = useState([0, 50000]);
    const [maxPrice, setMaxPrice] = useState(50000);
    const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
    const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null);
    const [isProcessingPayment, setIsProcessingPayment] = useState(false);

    const getBookingPrice = (item: BookingItem | null): string => {
        if (!item) return 'N/A';
        if ('price' in item && item.price) return item.price;
        if ('pricePerDay' in item && item.pricePerDay) return item.pricePerDay;
        if ('pricePerHour' in item && item.pricePerHour) return item.pricePerHour;
        if ('fare' in item && item.fare) return item.fare;
        if ('priceRange' in item && item.priceRange) return item.priceRange; // For restaurants, could be '$$'
        return 'N/A';
    }

    const getBookingPriceAsNumber = (item: BookingItem | null): number => {
        const priceStr = getBookingPrice(item);
        if (priceStr) {
            const price = parseFloat(priceStr.replace(/[^0-9.-]+/g,""));
            return isNaN(price) ? 0 : price;
        }
        return 0;
    }


    const filteredResults = useMemo(() => {
        return results.filter(item => {
            const price = getBookingPriceAsNumber(item);
            // For items with a real price, filter by range
            if (price > 0) {
                 return price >= priceRange[0] && price <= priceRange[1];
            }
            // For items without a clear price (like restaurants with '$$$'), always show them.
            if ('priceRange' in item) { 
                return true;
            }
            
            return true;
        });
    }, [results, priceRange]);

    useEffect(() => {
        if (results.length > 0) {
            const prices = results.map(item => getBookingPriceAsNumber(item)).filter(p => p > 0);

            const max = prices.length > 0 ? Math.ceil(Math.max(...prices) / 100) * 100 : 0;
            if(max > 0) {
                setMaxPrice(max);
                setPriceRange([0, max]);
            } else {
                setMaxPrice(50000);
                setPriceRange([0, 50000]);
            }
        }
    }, [results]);


    async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsLoading(true);
        setResults([]);

        const formData = new FormData(event.currentTarget);
        const bookingType = formData.get('bookingType') as HandleBookingInput['bookingType'];
        
        let searchParams: Record<string, any> = {};

        for (const [key, value] of formData.entries()) {
            if (key !== 'bookingType' && value) {
                searchParams[key] = value;
            }
        }
        
        try {
            const response = await handleBooking({ bookingType, searchParams, currency });
            if (response.error) {
                toast({
                    variant: 'destructive',
                    title: 'Search Failed',
                    description: response.error,
                });
                setResults([]);
            } else {
                setResults(response.results);
            }
        } catch (error) {
            console.error("Booking failed:", error);
            toast({
                variant: 'destructive',
                title: 'Search Failed',
                description: 'Could not retrieve booking options. Please try again.',
            });
        } finally {
            setIsLoading(false);
        }
    }
    
    const handleBookNow = (item: BookingItem) => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Login Required', description: 'Please log in to make a booking.' });
            return;
        }
        setSelectedBooking(item);
        setIsPaymentDialogOpen(true);
    }
    
    const handlePayment = async () => {
        if (!selectedBooking || !user) {
          toast({ variant: 'destructive', title: 'Error', description: 'You must be logged in to book.' });
          return;
        }
        setIsProcessingPayment(true);
    
        // Simulate payment processing
        await new Promise(resolve => setTimeout(resolve, 2000));
    
        const userDocRef = doc(db, 'users', user.uid);
        const bookingData = {
          id: `booking_${Date.now()}`,
          type: activeTab,
          details: selectedBooking,
          bookingDate: new Date().toISOString(),
          status: 'Confirmed',
        };
    
        const userDoc = await getDoc(userDocRef);
    
        const writePromise = userDoc.exists()
          ? updateDoc(userDocRef, { bookings: arrayUnion(bookingData) })
          : setDoc(userDocRef, { bookings: [bookingData] });
    
        writePromise
          .then(() => {
            const itemName = getBookingName(selectedBooking);
            toast({
              title: 'Booking Confirmed!',
              description: (
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <span>Your booking for {itemName} is confirmed.</span>
                </div>
              ),
            });
          })
          .catch(async (serverError) => {
            // This is the new, structured error handling.
            const operation = userDoc.exists() ? 'update' : 'create';
            const payload = userDoc.exists() ? { bookings: arrayUnion(bookingData) } : { bookings: [bookingData] };

            const permissionError = new FirestorePermissionError({
              path: userDocRef.path,
              operation: operation,
              requestResourceData: payload,
            });
            
            // Emit the rich error for the global listener to catch.
            errorEmitter.emit('permission-error', permissionError);

            // You can still show a generic toast to the user if you wish, but the detailed error is now being handled.
             toast({
                variant: 'destructive',
                title: 'Booking Failed',
                description: 'Could not save your booking due to a permission error.',
            });
          })
          .finally(() => {
            setIsProcessingPayment(false);
            setIsPaymentDialogOpen(false);
          });
      };
    
    const getBookingName = (item: BookingItem | null) => {
        if (!item) return '';
        if ('name' in item) return item.name;
        if ('airline' in item) return `${item.airline} ${item.flightNumber}`;
        if ('trainName' in item) return item.trainName;
        if ('operator' in item) return `${item.operator} Bus`;
        if ('line' in item) return `Metro: ${item.line}`;
        return 'Booking';
    }


  return (
    <>
    <div className="text-white min-h-full explore-bg p-4 md:p-0">
      <div className="container mx-auto">
        <div className="text-center py-12">
            <h1 className="text-4xl md:text-5xl font-bold font-headline tracking-tight">Book Your Entire Trip</h1>
            <p className="text-lg md:text-xl text-white/80 mt-2">Flights, hotels, cars, and more. All in one place.</p>
        </div>

        <Card className="bg-white/5 border-white/10 backdrop-blur-sm shadow-2xl">
          <CardContent className="p-4 md:p-6">
            <div className="flex justify-end mb-4">
              <div className="flex items-center gap-2">
                  <Label htmlFor="currency">Currency</Label>
                   <Select value={currency} onValueChange={setCurrency}>
                      <SelectTrigger className="bg-white/10 border-white/20 w-[120px]">
                          <SelectValue placeholder="Currency" />
                      </SelectTrigger>
                      <SelectContent>
                          <SelectItem value="INR">INR</SelectItem>
                          <SelectItem value="USD">USD</SelectItem>
                          <SelectItem value="EUR">EUR</SelectItem>
                      </SelectContent>
                  </Select>
              </div>
            </div>
            <Tabs defaultValue="flight" className="w-full" onValueChange={(value) => { setActiveTab(value); setResults([]); setPriceRange([0, 50000]); setMaxPrice(50000); }}>
              <TabsList className="grid w-full grid-cols-3 md:grid-cols-5 lg:grid-cols-10 bg-transparent p-0">
                {bookingCategories.map(({ name, icon: Icon, content }) => (
                  <TabsTrigger key={content} value={content} className="flex-col h-16 gap-1 text-white/70 data-[state=active]:bg-white/10 data-[state=active]:text-white data-[state=active]:shadow-inner rounded-md">
                    <Icon className="h-5 w-5" />
                    <span className="text-xs">{name}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
              
              <div className="mt-6">
                <TabsContent value="flight">
                    <form onSubmit={handleSearch} className="space-y-4">
                       <input type="hidden" name="bookingType" value="flight" />
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>From</Label><Input name="from" placeholder="e.g. New York (JFK)" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>To</Label><Input name="to" placeholder="e.g. London (LHR)" className="bg-white/10 border-white/20" /></div>
                        </div>
                         <div className="grid md:grid-cols-3 gap-4">
                            <div className="space-y-2"><Label>Depart</Label><DatePicker name="departDate"/></div>
                            <div className="space-y-2"><Label>Return</Label><DatePicker name="returnDate" /></div>
                            <div className="space-y-2"><Label>Passengers</Label><Input name="passengers" type="number" defaultValue={1} className="bg-white/10 border-white/20" /></div>
                        </div>
                        <Button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                            Search Flights
                        </Button>
                    </form>
                </TabsContent>
                <TabsContent value="hotel">
                     <form onSubmit={handleSearch} className="space-y-4">
                        <input type="hidden" name="bookingType" value="hotel" />
                        <div className="space-y-2"><Label>Destination</Label><Input name="destination" placeholder="e.g. Paris, France" className="bg-white/10 border-white/20" /></div>
                         <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Check-in</Label><DatePicker name="checkIn"/></div>
                            <div className="space-y-2"><Label>Check-out</Label><DatePicker name="checkOut"/></div>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Guests</Label><Input name="guests" type="number" defaultValue={2} className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>Rooms</Label><Input name="rooms" type="number" defaultValue={1} className="bg-white/10 border-white/20" /></div>
                        </div>
                         <Button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                            Search Hotels
                        </Button>
                    </form>
                </TabsContent>
                <TabsContent value="car">
                     <form onSubmit={handleSearch} className="space-y-4">
                        <input type="hidden" name="bookingType" value="car" />
                        <div className="space-y-2"><Label>Pickup Location</Label><Input name="location" placeholder="e.g. Airport or City" className="bg-white/10 border-white/20" /></div>
                         <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Pickup Date</Label><DatePicker name="pickupDate"/></div>
                            <div className="space-y-2"><Label>Dropoff Date</Label><DatePicker name="dropoffDate"/></div>
                        </div>
                        <Button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                           {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                            Search Cars
                        </Button>
                    </form>
                </TabsContent>
                 <TabsContent value="metro">
                     <form onSubmit={handleSearch} className="space-y-4">
                        <input type="hidden" name="bookingType" value="metro" />
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>From Station</Label><Input name="fromStation" placeholder="e.g. Central Station" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>To Station</Label><Input name="toStation" placeholder="e.g. Museum Station" className="bg-white/10 border-white/20" /></div>
                        </div>
                         <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Date</Label><DatePicker name="date"/></div>
                            <div className="space-y-2">
                                <Label>Class</Label>
                                <Select name="class">
                                    <SelectTrigger className="bg-white/10 border-white/20"><SelectValue placeholder="Select class" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="standard">Standard</SelectItem>
                                        <SelectItem value="premium">Premium</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <Button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                             {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                            Search Metro
                        </Button>
                    </form>
                </TabsContent>
                 <TabsContent value="restaurant">
                     <form onSubmit={handleSearch} className="space-y-4">
                        <input type="hidden" name="bookingType" value="restaurant" />
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>City or Area</Label><Input name="location" placeholder="e.g. Downtown Manhattan" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>Cuisine</Label><Input name="cuisine" placeholder="e.g. Italian, Sushi" className="bg-white/10 border-white/20" /></div>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Date</Label><DatePicker name="date"/></div>
                            <div className="space-y-2"><Label>Number of Guests</Label><Input name="guests" type="number" defaultValue={2} className="bg-white/10 border-white/20" /></div>
                        </div>
                        <Button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                             {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                            Search Restaurants
                        </Button>
                    </form>
                </TabsContent>
                <TabsContent value="train">
                     <form onSubmit={handleSearch} className="space-y-4">
                        <input type="hidden" name="bookingType" value="train" />
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>From Station</Label><Input name="from" placeholder="e.g. Mumbai" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>To Station</Label><Input name="to" placeholder="e.g. Delhi" className="bg-white/10 border-white/20" /></div>
                        </div>
                        <div className="space-y-2"><Label>Date</Label><DatePicker name="date"/></div>
                        <Button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                            Search Trains
                        </Button>
                    </form>
                </TabsContent>
                 <TabsContent value="bus">
                     <form onSubmit={handleSearch} className="space-y-4">
                        <input type="hidden" name="bookingType" value="bus" />
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>From City</Label><Input name="from" placeholder="e.g. Bangalore" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>To City</Label><Input name="to" placeholder="e.g. Goa" className="bg-white/10 border-white/20" /></div>
                        </div>
                        <div className="space-y-2"><Label>Date</Label><DatePicker name="date"/></div>
                        <Button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                            Search Buses
                        </Button>
                    </form>
                </TabsContent>
                 <TabsContent value="bike">
                     <form onSubmit={handleSearch} className="space-y-4">
                        <input type="hidden" name="bookingType" value="bike" />
                        <div className="space-y-2"><Label>Location</Label><Input name="location" placeholder="e.g. Goa" className="bg-white/10 border-white/20" /></div>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Pickup Date</Label><DatePicker name="pickupDate"/></div>
                            <div className="space-y-2"><Label>Return Date</Label><DatePicker name="returnDate"/></div>
                        </div>
                        <Button type="submit" disabled={isLoading} className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                            Search Bikes
                        </Button>
                    </form>
                </TabsContent>
                 {['activities', 'packages'].map(category => (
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
        
        {results.length > 0 && !isLoading && (
            <div className="mt-8">
                 {/* Price Filter */}
                {(activeTab === 'flight' || activeTab === 'hotel' || activeTab === 'car' || activeTab === 'train' || activeTab === 'bus' || activeTab === 'bike' ) && (
                    <Card className="mb-6 bg-white/5 border-white/10 backdrop-blur-sm">
                        <CardHeader>
                            <CardTitle>Filter by Price</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex gap-4 items-center">
                                <span className="text-sm font-medium w-24 text-right">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: currency, minimumFractionDigits: 0 }).format(priceRange[0])}</span>
                                <Slider
                                    value={priceRange}
                                    onValueChange={setPriceRange}
                                    max={maxPrice}
                                    step={100}
                                    className="w-full"
                                />
                                <span className="text-sm font-medium w-24">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: currency, minimumFractionDigits: 0 }).format(priceRange[1])}</span>
                            </div>
                        </CardContent>
                    </Card>
                )}
                <h2 className="text-3xl font-bold font-headline mb-4">Search Results ({filteredResults.length})</h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredResults.map((item, index) => {
                       if (activeTab === 'hotel' && 'amenities' in item && item.imageUrl) {
                            return (
                                <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-sm text-white overflow-hidden">
                                    <div className="relative h-48 w-full">
                                        <Image src={item.imageUrl} alt={item.name} width={400} height={300} className="w-full h-full object-cover" data-ai-hint={item.aiHint} />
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
                                    <CardFooter>
                                        <Button onClick={() => handleBookNow(item)} className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600">Book Now</Button>
                                    </CardFooter>
                                </Card>
                            )
                        } else if (activeTab === 'flight' && 'flightNumber' in item) {
                            return (
                                <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-sm text-white">
                                    <CardHeader>
                                        <CardTitle className="font-headline flex justify-between items-center">{item.airline} <span className="text-sm font-normal text-white/70">{item.flightNumber}</span></CardTitle>
                                        <CardDescription className="text-white/80">{item.from} to {item.to} ({item.stops} stop)</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <div><p className="text-lg font-bold">{item.departureTime}</p><p className="text-xs text-white/60">Departure</p></div>
                                            <div className="text-center"><Plane className="w-5 h-5 mx-auto"/><p className="text-xs text-white/60">{item.duration}</p></div>
                                            <div><p className="text-lg font-bold">{item.arrivalTime}</p><p className="text-xs text-white/60">Arrival</p></div>
                                        </div>
                                        <p className="text-2xl font-bold text-center">{item.price}</p>
                                    </CardContent>
                                     <CardFooter>
                                        <Button onClick={() => handleBookNow(item)} className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600">Book Now</Button>
                                    </CardFooter>
                                </Card>
                            )
                        } else if (activeTab === 'car' && 'pricePerDay' in item && item.imageUrl) {
                            return (
                                <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-sm text-white overflow-hidden">
                                    <div className="relative h-48 w-full"><Image src={item.imageUrl} alt={item.name} width={400} height={300} className="w-full h-full object-cover" data-ai-hint={item.aiHint} /></div>
                                    <CardHeader>
                                        <CardTitle className="font-headline">{item.name}</CardTitle>
                                        <CardDescription className="text-white/80 flex items-center justify-between">
                                           <span>{item.company}</span>
                                           <span className="flex items-center gap-1"><Star className="w-4 h-4 text-yellow-400 fill-yellow-400" /> {item.rating} / 5</span>
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent><p className="text-xl font-bold">{item.pricePerDay}</p></CardContent>
                                    <CardFooter><Button onClick={() => handleBookNow(item)} className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600">Book Now</Button></CardFooter>
                                </Card>
                            )
                        } else if (activeTab === 'train' && 'trainNumber' in item) {
                            return (
                                <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-sm text-white">
                                    <CardHeader>
                                        <CardTitle className="font-headline flex justify-between items-center">{item.trainName} <span className="text-sm font-normal text-white/70">#{item.trainNumber}</span></CardTitle>
                                        <CardDescription className="text-white/80">{item.departureStation} to {item.arrivalStation}</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <div><p className="text-lg font-bold">{item.departureTime}</p><p className="text-xs text-white/60">Departs</p></div>
                                            <div className="text-center"><Clock className="w-5 h-5 mx-auto"/><p className="text-xs text-white/60">{item.duration}</p></div>
                                            <div><p className="text-lg font-bold">{item.arrivalTime}</p><p className="text-xs text-white/60">Arrives</p></div>
                                        </div>
                                        <p className="text-2xl font-bold text-center">{item.price}</p>
                                    </CardContent>
                                    <CardFooter><Button onClick={() => handleBookNow(item)} className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600">Book Now</Button></CardFooter>
                                </Card>
                            )
                        } else if (activeTab === 'bus' && 'operator' in item) {
                             return (
                                <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-sm text-white">
                                    <CardHeader>
                                        <CardTitle className="font-headline flex justify-between items-center">{item.operator}<Badge variant="outline" className="text-white border-white/50">{item.busType}</Badge></CardTitle>
                                        <CardDescription className="text-white/80 flex items-center justify-between">
                                            <span>{item.departure.split(' at ')[0]} to {item.arrival.split(' at ')[0]}</span>
                                            <span className="flex items-center gap-1"><Star className="w-4 h-4 text-yellow-400 fill-yellow-400" /> {item.rating} / 5</span>
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="flex justify-between text-sm">
                                            <div><p className="font-semibold">Departure</p><p className="text-white/70">{item.departure.split(' at ')[1]}</p></div>
                                            <div><p className="font-semibold">Arrival</p><p className="text-white/70">{item.arrival.split(' at ')[1]}</p></div>
                                            <div><p className="font-semibold">Duration</p><p className="text-white/70">{item.duration}</p></div>
                                        </div>
                                        <p className="text-2xl font-bold text-center">{item.price}</p>
                                    </CardContent>
                                    <CardFooter><Button onClick={() => handleBookNow(item)} className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600">Book Now</Button></CardFooter>
                                </Card>
                            )
                        } else if (activeTab === 'metro' && 'fromStation' in item) {
                            return (
                                <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-sm text-white">
                                    <CardHeader>
                                        <CardTitle className="font-headline">{item.line}</CardTitle>
                                        <CardDescription className="text-white/80">{item.fromStation} to {item.toStation}</CardDescription>
                                    </CardHeader>
                                    <CardContent className="flex justify-between items-center">
                                        <div><p className="text-xs text-white/60">Fare</p><p className="text-xl font-bold">{item.fare}</p></div>
                                        <div><p className="text-xs text-white/60">Duration</p><p className="text-xl font-bold">{item.duration}</p></div>
                                    </CardContent>
                                    <CardFooter><Button onClick={() => handleBookNow(item)} className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600">Buy Ticket</Button></CardFooter>
                                </Card>
                            )
                        } else if (activeTab === 'bike' && 'pricePerHour' in item && item.imageUrl) {
                            return (
                                <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-sm text-white overflow-hidden">
                                    <div className="relative h-48 w-full"><Image src={item.imageUrl} alt={item.name} width={400} height={300} className="w-full h-full object-cover" data-ai-hint={item.aiHint} /></div>
                                    <CardHeader>
                                        <CardTitle className="font-headline">{item.name}</CardTitle>
                                        <CardDescription className="text-white/80 flex items-center justify-between">
                                           <span>{item.company}</span>
                                           <span className="flex items-center gap-1"><MapPin className="w-4 h-4"/> {item.location}</span>
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent><p className="text-xl font-bold">{item.pricePerHour}</p></CardContent>
                                    <CardFooter><Button onClick={() => handleBookNow(item)} className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600">Rent Now</Button></CardFooter>
                                </Card>
                            )
                        } else if (activeTab === 'restaurant' && 'cuisine' in item && item.imageUrl) {
                            return (
                                <Card key={index} className="bg-white/5 border-white/10 backdrop-blur-sm text-white overflow-hidden">
                                    <div className="relative h-48 w-full"><Image src={item.imageUrl} alt={item.name} width={400} height={300} className="w-full h-full object-cover" data-ai-hint={item.aiHint} /></div>
                                    <CardHeader>
                                        <CardTitle className="font-headline">{item.name}</CardTitle>
                                        <CardDescription className="text-white/80 flex items-center justify-between">
                                           <span>{item.cuisine}</span>
                                           <span className="flex items-center gap-1"><Star className="w-4 h-4 text-yellow-400 fill-yellow-400" /> {item.rating} / 5</span>
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent><p className="text-xl font-bold">{item.priceRange}</p></CardContent>
                                    <CardFooter><Button onClick={() => handleBookNow(item)} className="w-full bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600">Reserve Table</Button></CardFooter>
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
    <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="sm:max-w-[425px] bg-gray-900 border-white/10 text-white">
            <DialogHeader>
                <DialogTitle className="font-headline text-2xl">Complete Your Booking</DialogTitle>
                <DialogDescription className="text-white/70">
                    Finalize payment for {getBookingName(selectedBooking)}.
                </DialogDescription>
            </DialogHeader>
            <div className="py-4">
                <div className="bg-white/10 rounded-lg p-6 flex flex-col items-center text-center">
                    <p className="text-white/80">Scan to pay with any UPI app</p>
                    <div className="w-48 h-48 bg-white my-4 flex items-center justify-center rounded-md">
                        {/* Placeholder for QR Code */}
                        <Image 
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=roam-ai@mock&pn=RoamAI&am=${getBookingPriceAsNumber(selectedBooking)}&cu=${currency}`}
                          width={150} 
                          height={150} 
                          alt="UPI QR Code"
                          key={selectedBooking ? getBookingPrice(selectedBooking) : 'qr'} // Force re-render
                          data-ai-hint="qr code" 
                        />
                    </div>
                    <p className="font-bold text-2xl">{getBookingPrice(selectedBooking)}</p>
                    <div className="w-full flex items-center my-4">
                        <div className="flex-grow border-t border-white/20"></div>
                        <span className="flex-shrink mx-4 text-white/60 text-sm">OR</span>
                        <div className="flex-grow border-t border-white/20"></div>
                    </div>
                    <Label htmlFor="upi-id" className="sr-only">UPI ID</Label>
                    <Input id="upi-id" placeholder="Enter your UPI ID" className="bg-white/10 border-white/20 text-center" defaultValue="traveler@upi" />
                </div>
            </div>
            <DialogFooter>
                <Button 
                    onClick={handlePayment} 
                    disabled={isProcessingPayment} 
                    className="w-full h-12 bg-gradient-to-r from-green-500 to-emerald-500 text-white text-lg font-bold hover:from-green-600 hover:to-emerald-600"
                >
                    {isProcessingPayment ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : `Pay ${getBookingPrice(selectedBooking)}`}
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
    </>
  );
}
