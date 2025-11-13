
'use client'

import { useState, useEffect } from "react";
import Image from "next/image";
import { Plane, Hotel, Car, Train, Bus, User, Calendar, ExternalLink, Building, Users, MapPin, Utensils } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";

const DatePicker = ({ name, placeholder = "Pick a date" }: { name?: string, placeholder?: string }) => {
    const [date, setDate] = useState<Date | undefined>();
    return (
      <>
        <input type="hidden" name={name} value={date ? format(date, "yyyy-MM-dd") : ""} />
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start text-left font-normal bg-white/10 border-white/20 hover:bg-white/20 text-white">
                    <Calendar className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : <span>{placeholder}</span>}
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

const AlternativeBookingLink = ({ name, url, icon }: { name: string, url: string, icon: string }) => (
    <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-white/70 hover:text-white hover:underline">
        <Image src={icon} alt={`${name} logo`} width={16} height={16} data-ai-hint={`${name} logo`} />
        {name}
        <ExternalLink className="h-3 w-3" />
    </a>
)


export default function BookingsPage() {
    const [flightForm, setFlightForm] = useState({ origin: '', destination: '', date: '', passengers: '1', class: 'economy' });
    const [hotelForm, setHotelForm] = useState({ destination: '', checkin: '', checkout: '', guests: '2' });
    const [cabForm, setCabForm] = useState({ pickup: '', drop: '' });
    const [busForm, setBusForm] = useState({ from: '', to: '', date: '' });
    
    const handleFlightSearch = () => {
        const url = `https://www.skyscanner.co.in/transport/flights?adults=${flightForm.passengers}&origin=${flightForm.origin}&destination=${flightForm.destination}&outboundDate=${flightForm.date ? format(new Date(flightForm.date), 'yyyy-MM-dd') : ''}&cabinClass=${flightForm.class}`;
        window.open(url, '_blank');
    };
    
    const handleHotelSearch = () => {
        const url = `https://www.booking.com/searchresults.html?ss=${hotelForm.destination}&checkin=${hotelForm.checkin ? format(new Date(hotelForm.checkin), 'yyyy-MM-dd') : ''}&checkout=${hotelForm.checkout ? format(new Date(hotelForm.checkout), 'yyyy-MM-dd') : ''}&group_adults=${hotelForm.guests}`;
        window.open(url, '_blank');
    };

    return (
        <div className="min-h-full p-4 md:p-6 text-white explore-bg">
            <div className="container mx-auto">
                <div className="text-center py-8 md:py-12">
                    <h1 className="text-4xl md:text-6xl font-bold font-headline tracking-tight">Bookings & Reservations</h1>
                    <p className="text-lg md:text-xl text-white/80 mt-2 max-w-3xl mx-auto">Your central hub for planning and booking every part of your journey. Find the best deals on flights, hotels, and more.</p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-2 gap-6 lg:gap-8">
                    {/* FLIGHTS */}
                    <Card className="bg-white/5 border-white/10 backdrop-blur-sm shadow-2xl">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl font-headline"><Plane className="text-blue-400" /> Flight Booking</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2"><Label>Origin</Label><Input value={flightForm.origin} onChange={e => setFlightForm({...flightForm, origin: e.target.value})} placeholder="e.g. DEL" className="bg-white/10 border-white/20" /></div>
                                <div className="space-y-2"><Label>Destination</Label><Input value={flightForm.destination} onChange={e => setFlightForm({...flightForm, destination: e.target.value})} placeholder="e.g. BOM" className="bg-white/10 border-white/20" /></div>
                            </div>
                            <div className="space-y-2"><Label>Travel Date</Label><DatePicker name="flightDate" placeholder="Select departure date"/></div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2"><Label>Passengers</Label><Input value={flightForm.passengers} onChange={e => setFlightForm({...flightForm, passengers: e.target.value})} type="number" placeholder="1" className="bg-white/10 border-white/20" /></div>
                                <div className="space-y-2"><Label>Class</Label>
                                    <Select value={flightForm.class} onValueChange={value => setFlightForm({...flightForm, class: value})}>
                                        <SelectTrigger className="bg-white/10 border-white/20"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="economy">Economy</SelectItem>
                                            <SelectItem value="premiumeconomy">Premium Economy</SelectItem>
                                            <SelectItem value="business">Business</SelectItem>
                                            <SelectItem value="first">First</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="flex-col items-start gap-4">
                            <Button onClick={handleFlightSearch} className="w-full h-12 bg-gradient-to-r from-blue-500 to-cyan-400 text-white text-lg font-bold">Search Flights</Button>
                            <div className="flex justify-around w-full items-center">
                                <AlternativeBookingLink name="MakeMyTrip" url="https://www.makemytrip.com/flights/" icon="https://img.uxwing.com/sites/default/files/makemytrip-logo-icon.png" />
                                <AlternativeBookingLink name="Expedia" url="https://www.expedia.com" icon="https://img.uxwing.com/sites/default/files/expedia-logo-icon.png" />
                                <AlternativeBookingLink name="Cleartrip" url="https://www.cleartrip.com" icon="https://img.uxwing.com/sites/default/files/cleartrip-logo-icon.png" />
                            </div>
                        </CardFooter>
                    </Card>

                    {/* HOTELS */}
                    <Card className="bg-white/5 border-white/10 backdrop-blur-sm shadow-2xl">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl font-headline"><Hotel className="text-purple-400" /> Hotel Booking</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <div className="space-y-2"><Label>Destination</Label><Input value={hotelForm.destination} onChange={e => setHotelForm({...hotelForm, destination: e.target.value})} placeholder="e.g. Paris, France" className="bg-white/10 border-white/20" /></div>
                             <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2"><Label>Check-in</Label><DatePicker name="checkin" placeholder="Select check-in"/></div>
                                <div className="space-y-2"><Label>Check-out</Label><DatePicker name="checkout" placeholder="Select check-out"/></div>
                             </div>
                             <div className="space-y-2"><Label>Guests</Label><Input value={hotelForm.guests} onChange={e => setHotelForm({...hotelForm, guests: e.target.value})} type="number" placeholder="2" className="bg-white/10 border-white/20" /></div>
                        </CardContent>
                        <CardFooter className="flex-col items-start gap-4">
                            <Button onClick={handleHotelSearch} className="w-full h-12 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-lg font-bold">Find Hotels</Button>
                             <div className="flex justify-around w-full items-center">
                                <AlternativeBookingLink name="Agoda" url="https://www.agoda.com" icon="https://img.uxwing.com/sites/default/files/agoda-logo-icon.png" />
                                <AlternativeBookingLink name="Trivago" url="https://www.trivago.com" icon="https://img.uxwing.com/sites/default/files/trivago-logo-icon.png" />
                                <AlternativeBookingLink name="Airbnb" url="https://www.airbnb.com" icon="https://img.uxwing.com/sites/default/files/airbnb-logo-icon.png" />
                            </div>
                        </CardFooter>
                    </Card>

                    {/* CABS */}
                    <Card className="bg-white/5 border-white/10 backdrop-blur-sm shadow-2xl">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl font-headline"><Car className="text-yellow-400" /> Cab & Car Rental</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2"><Label>Pickup Location</Label><Input value={cabForm.pickup} onChange={e => setCabForm({...cabForm, pickup: e.target.value})} placeholder="e.g. Current Location" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>Drop Location</Label><Input value={cabForm.drop} onChange={e => setCabForm({...cabForm, drop: e.target.value})} placeholder="e.g. Airport" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>Date & Time</Label><DatePicker name="cabDate" placeholder="Select pickup time"/></div>
                        </CardContent>
                        <CardFooter className="flex-col items-start gap-4">
                            <div className="grid grid-cols-2 gap-4 w-full">
                                <a href={`https://m.uber.com/ul/?action=setPickup&pickup[formatted_address]=${cabForm.pickup}&dropoff[formatted_address]=${cabForm.drop}`} target="_blank" rel="noopener noreferrer" className="w-full">
                                    <Button className="w-full h-12 bg-black text-white text-lg font-bold hover:bg-gray-800">Book Uber</Button>
                                </a>
                                 <a href={`https://book.olacabs.com/`} target="_blank" rel="noopener noreferrer" className="w-full">
                                    <Button className="w-full h-12 bg-green-500 text-white text-lg font-bold hover:bg-green-600">Book Ola</Button>
                                </a>
                            </div>
                        </CardFooter>
                    </Card>

                    {/* BUS */}
                    <Card className="bg-white/5 border-white/10 backdrop-blur-sm shadow-2xl">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-2xl font-headline"><Bus className="text-red-400" /> Bus Booking</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2"><Label>From</Label><Input value={busForm.from} onChange={e => setBusForm({...busForm, from: e.target.value})} placeholder="e.g. Bangalore" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>To</Label><Input value={busForm.to} onChange={e => setBusForm({...busForm, to: e.target.value})} placeholder="e.g. Goa" className="bg-white/10 border-white/20" /></div>
                            <div className="space-y-2"><Label>Travel Date</Label><DatePicker name="busDate" placeholder="Select travel date"/></div>
                        </CardContent>
                        <CardFooter className="flex-col items-start gap-4">
                             <a href={`https://www.redbus.in/bus-tickets/${busForm.from.toLowerCase()}-to-${busForm.to.toLowerCase()}`} target="_blank" rel="noopener noreferrer" className="w-full">
                                <Button className="w-full h-12 bg-red-600 text-white text-lg font-bold">Search Buses on Redbus</Button>
                            </a>
                             <div className="flex justify-around w-full items-center">
                                <AlternativeBookingLink name="Abhibus" url="https://www.abhibus.com" icon="https://img.uxwing.com/sites/default/files/abhibus-logo-icon.png" />
                                <AlternativeBookingLink name="KSRTC" url="https://www.ksrtc.in" icon="https://img.uxwing.com/sites/default/files/ksrtc-logo-icon.png" />
                            </div>
                        </CardFooter>
                    </Card>

                </div>

                <div className="mt-12">
                     <h2 className="text-3xl font-bold text-center mb-6 font-headline">Recommended For You</h2>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                            <CardHeader><CardTitle className="flex items-center gap-2"><MapPin/> Top Places</CardTitle></CardHeader>
                            <CardContent className="space-y-3">
                                <p>1. Eiffel Tower, Paris</p>
                                <p>2. Colosseum, Rome</p>
                                <p>3. Statue of Liberty, New York</p>
                            </CardContent>
                        </Card>
                         <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                            <CardHeader><CardTitle className="flex items-center gap-2"><Building/> Top Hotels</CardTitle></CardHeader>
                            <CardContent className="space-y-3">
                                <p>1. Burj Al Arab, Dubai</p>
                                <p>2. The Plaza, New York</p>
                                <p>3. Marina Bay Sands, Singapore</p>
                            </CardContent>
                        </Card>
                         <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                            <CardHeader><CardTitle className="flex items-center gap-2"><Utensils/> Top Food Spots</CardTitle></CardHeader>
                            <CardContent className="space-y-3">
                                <p>1. Osteria Francescana, Italy</p>
                                <p>2. Gaggan, Thailand</p>
                                <p>3. Central, Peru</p>
                            </CardContent>
                        </Card>
                     </div>
                </div>

            </div>
        </div>
    );
}
