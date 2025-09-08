
'use client'

import { useState } from "react";
import { Plane, Hotel, Car, Train, Bus, Bike, Utensils, Ticket, Sailboat, Package, MountainSnow, Search, Calendar, User, MapPin, TramFront } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";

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

const SearchForm = ({ children }: { children: React.ReactNode }) => (
    <div className="space-y-4">
        {children}
        <Button className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white hover:from-orange-600 hover:to-pink-600">
            <Search className="mr-2 h-4 w-4" />
            Search
        </Button>
    </div>
);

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
                    <SearchForm>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>From</Label><Input placeholder="e.g. New York (JFK)" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>To</Label><Input placeholder="e.g. London (LHR)" className="bg-white/10 border-white/20" /></div>
                        </div>
                         <div className="grid md:grid-cols-3 gap-4">
                            <div className="space-y-2"><Label>Depart</Label><DatePicker /></div>
                            <div className="space-y-2"><Label>Return</Label><DatePicker /></div>
                            <div className="space-y-2"><Label>Passengers</Label><Input type="number" defaultValue={1} className="bg-white/10 border-white/20" /></div>
                        </div>
                    </SearchForm>
                </TabsContent>
                <TabsContent value="hotels">
                     <SearchForm>
                        <div className="space-y-2"><Label>Destination</Label><Input placeholder="e.g. Paris, France" className="bg-white/10 border-white/20" /></div>
                         <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Check-in</Label><DatePicker /></div>
                            <div className="space-y-2"><Label>Check-out</Label><DatePicker /></div>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Guests</Label><Input type="number" defaultValue={2} className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>Rooms</Label><Input type="number" defaultValue={1} className="bg-white/10 border-white/20" /></div>
                        </div>
                    </SearchForm>
                </TabsContent>
                <TabsContent value="cars">
                     <SearchForm>
                        <div className="space-y-2"><Label>Pickup Location</Label><Input placeholder="e.g. Airport or City" className="bg-white/10 border-white/20" /></div>
                         <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Pickup Date</Label><DatePicker /></div>
                            <div className="space-y-2"><Label>Dropoff Date</Label><DatePicker /></div>
                        </div>
                    </SearchForm>
                </TabsContent>
                 <TabsContent value="metro">
                     <SearchForm>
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
                    </SearchForm>
                </TabsContent>
                 <TabsContent value="restaurants">
                     <SearchForm>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>City or Area</Label><Input placeholder="e.g. Downtown Manhattan" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>Cuisine</Label><Input placeholder="e.g. Italian, Sushi" className="bg-white/10 border-white/20" /></div>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Date</Label><DatePicker /></div>
                            <div className="space-y-2"><Label>Number of Guests</Label><Input type="number" defaultValue={2} className="bg-white/10 border-white/20" /></div>
                        </div>
                    </SearchForm>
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
      </div>
    </div>
  );
}
