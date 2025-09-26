
'use server';
/**
 * @fileOverview An AI agent for handling various booking requests.
 *
 * - handleBooking - A function that simulates searching for flights, hotels, etc.
 * - HandleBookingInput - The input type for the handleBooking function.
 * - HandleBookingOutput - The return type for the handleBooking function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const HotelResultSchema = z.object({
  name: z.string().describe('The name of the hotel.'),
  price: z.string().describe('The price per night.'),
  rating: z.number().describe('The customer rating, out of 5.'),
  amenities: z.array(z.string()).describe('A list of key amenities.'),
  imageUrl: z.string().describe('A placeholder image URL for the hotel.'),
  aiHint: z.string().describe('An AI hint for the image, e.g., "hotel exterior".'),
});

const FlightResultSchema = z.object({
  airline: z.string().describe("The name of the airline."),
  flightNumber: z.string().describe("The flight number."),
  departureTime: z.string().describe("The departure time."),
  arrivalTime: z.string().describe("The arrival time."),
  price: z.string().describe("The price of the flight ticket."),
  duration: z.string().describe("The total duration of the flight."),
  from: z.string().describe("The departure city or airport."),
  to: z.string().describe("The arrival city or airport."),
  stops: z.number().describe("The number of stops."),
});


const CarResultSchema = z.object({
    name: z.string().describe("The name or model of the car."),
    company: z.string().describe("The rental company."),
    pricePerDay: z.string().describe("The rental price per day."),
    rating: z.number().describe("The customer rating out of 5."),
    imageUrl: z.string().describe("A placeholder image URL for the car."),
    aiHint: z.string().describe('An AI hint for the image, e.g., "sedan car".'),
});

const TrainResultSchema = z.object({
    trainName: z.string().describe("The name of the train."),
    trainNumber: z.string().describe("The train number."),
    departureStation: z.string().describe("The departure station."),
    arrivalStation: z.string().describe("The arrival station."),
    departureTime: z.string().describe("The departure time."),
    arrivalTime: z.string().describe("The arrival time."),
    price: z.string().describe("The price of the ticket."),
    duration: z.string().describe("The total journey duration."),
});

const BusResultSchema = z.object({
    operator: z.string().describe("The name of the bus operator."),
    busType: z.string().describe("The type of bus (e.g., Volvo, AC Sleeper)."),
    departure: z.string().describe("The departure location and time."),
    arrival: z.string().describe("The arrival location and time."),
    price: z.string().describe("The ticket price."),
    duration: z.string().describe("The journey duration."),
    rating: z.number().describe("The customer rating out of 5."),
});

const MetroResultSchema = z.object({
    line: z.string().describe("The metro line name or color."),
    fromStation: z.string().describe("The starting station."),
    toStation: z.string().describe("The destination station."),
    fare: z.string().describe("The fare for the journey."),
    duration: z.string().describe("The estimated travel time."),
});

const BikeResultSchema = z.object({
    name: z.string().describe("The name or model of the bike/scooter."),
    company: z.string().describe("The rental company."),
    pricePerHour: z.string().describe("The rental price per hour."),
    location: z.string().describe("The pickup location."),
    imageUrl: z.string().describe("A placeholder image URL for the bike."),
    aiHint: z.string().describe('An AI hint for the image, e.g., "scooter bike".'),
});

const RestaurantResultSchema = z.object({
    name: z.string().describe("The name of the restaurant."),
    cuisine: z.string().describe("The type of cuisine."),
    priceRange: z.string().describe("The price range, e.g., \'$$\' or \'$$$\'."),
    rating: z.number().describe("The customer rating out of 5."),
    imageUrl: z.string().describe("A placeholder image URL for the restaurant."),
    aiHint: z.string().describe('An AI hint for the image, e.g., "restaurant interior".'),
});

const BookingTypeSchema = z.enum([ "hotel", "flight", "car", "restaurant", "train", "bus", "metro", "bike", "activities", "packages" ]);
const AnyResultSchema = z.union([HotelResultSchema, FlightResultSchema, CarResultSchema, TrainResultSchema, BusResultSchema, MetroResultSchema, BikeResultSchema, RestaurantResultSchema]);


// This is the tool that simulates calling a real booking API.
// A developer would replace the logic inside this async function
// with actual calls to a third-party service like Skyscanner, Expedia, etc.
const findBookings = ai.defineTool(
    {
        name: 'findBookings',
        description: 'Searches for and returns a list of bookings (flights, hotels, etc.) based on user criteria.',
        inputSchema: z.object({
            bookingType: BookingTypeSchema.describe("The type of booking to search for."),
            searchParams: z.record(z.any()).describe("A record of search parameters, like dates, locations, etc."),
            currency: z.string().optional().describe("The currency for prices."),
        }),
        outputSchema: z.object({
            results: z.array(AnyResultSchema).describe('A list of search results matching the criteria.')
        }),
    },
    async (input) => {
        // In a real-world scenario, this is where you would call a
        // third-party API based on input.bookingType.
        // For this prototype, we'll return mock data.
        console.log(`Simulating API call for ${input.bookingType} with params:`, input.searchParams);
        
        const currencySymbol = input.currency === 'USD' ? '$' : input.currency === 'EUR' ? '€' : '₹';

        // Return 3 mock results based on booking type
        if (input.bookingType === 'flight') {
            return {
                results: [
                    { airline: 'IndiGo', flightNumber: '6E 204', from: 'DEL', to: 'BOM', departureTime: '10:45', arrivalTime: '12:55', duration: '2h 10m', stops: 0, price: `${currencySymbol}4,500` },
                    { airline: 'Vistara', flightNumber: 'UK 945', from: 'DEL', to: 'BOM', departureTime: '11:30', arrivalTime: '13:40', duration: '2h 10m', stops: 0, price: `${currencySymbol}5,200` },
                    { airline: 'Air India', flightNumber: 'AI 805', from: 'DEL', to: 'BOM', departureTime: '14:00', arrivalTime: '16:15', duration: '2h 15m', stops: 0, price: `${currencySymbol}4,850` },
                ]
            };
        }
        if (input.bookingType === 'hotel') {
             return {
                results: [
                    { name: 'The Taj Mahal Palace', price: `${currencySymbol}18,000/night`, rating: 4.9, amenities: ['Pool', 'Spa', 'Free WiFi'], imageUrl: 'https://picsum.photos/seed/taj-mahal-palace/400/300', aiHint: 'luxury hotel exterior' },
                    { name: 'Trident, Nariman Point', price: `${currencySymbol}15,500/night`, rating: 4.8, amenities: ['Ocean View', 'Gym', 'Restaurant'], imageUrl: 'https://picsum.photos/seed/trident-mumbai/400/300', aiHint: 'modern hotel sea' },
                    { name: 'The Oberoi, Mumbai', price: `${currencySymbol}17,000/night`, rating: 4.8, amenities: ['24-hour service', 'Bar', 'Pool'], imageUrl: 'https://picsum.photos/seed/oberoi-mumbai/400/300', aiHint: 'hotel lobby interior' },
                ]
            };
        }
        if (input.bookingType === 'car') {
            return {
                results: [
                    { name: 'Maruti Suzuki Swift', company: 'Hertz', pricePerDay: `${currencySymbol}2,500/day`, rating: 4.5, imageUrl: 'https://picsum.photos/seed/swift-car/400/300', aiHint: 'hatchback car' },
                    { name: 'Hyundai Creta', company: 'Avis', pricePerDay: `${currencySymbol}3,500/day`, rating: 4.7, imageUrl: 'https://picsum.photos/seed/creta-car/400/300', aiHint: 'suv car' },
                    { name: 'Toyota Innova Crysta', company: 'Zoomcar', pricePerDay: `${currencySymbol}4,800/day`, rating: 4.8, imageUrl: 'https://picsum.photos/seed/innova-car/400/300', aiHint: 'mpv car' },
                ]
            };
        }
        if (input.bookingType === 'train') {
            return {
                results: [
                    { trainName: 'Shatabdi Express', trainNumber: '12001', departureStation: 'NDLS', arrivalStation: 'BPL', departureTime: '06:00', arrivalTime: '14:25', duration: '8h 25m', price: `${currencySymbol}1,500` },
                    { trainName: 'Rajdhani Express', trainNumber: '12951', departureStation: 'BCT', arrivalStation: 'NDLS', departureTime: '17:00', arrivalTime: '08:32', duration: '15h 32m', price: `${currencySymbol}2,800` },
                    { trainName: 'Duronto Express', trainNumber: '12259', departureStation: 'SDAH', arrivalStation: 'NDLS', departureTime: '18:30', arrivalTime: '11:25', duration: '16h 55m', price: `${currencySymbol}3,200` },
                ]
            };
        }
        if (input.bookingType === 'bus') {
            return {
                results: [
                    { operator: 'RedBus', busType: 'AC Sleeper', departure: 'Bangalore at 21:00', arrival: 'Goa at 07:30', duration: '10h 30m', price: `${currencySymbol}1,200`, rating: 4.5 },
                    { operator: 'VRL Travels', busType: 'Volvo AC', departure: 'Mumbai at 20:30', arrival: 'Pune at 06:00', duration: '5h 30m', price: `${currencySymbol}800`, rating: 4.2 },
                    { operator: 'Neeta Tours', busType: 'Non-AC Seater', departure: 'Delhi at 22:00', arrival: 'Jaipur at 04:30', duration: '6h 30m', price: `${currencySymbol}550`, rating: 3.9 },
                ]
            };
        }
        if (input.bookingType === 'metro') {
            return {
                results: [
                    { line: 'Blue Line', fromStation: 'Rajiv Chowk', toStation: 'Noida City Centre', fare: `${currencySymbol}50`, duration: '45m' },
                    { line: 'Yellow Line', fromStation: 'Huda City Centre', toStation: 'Samaypur Badli', fare: `${currencySymbol}60`, duration: '1h 20m' },
                    { line: 'Pink Line', fromStation: 'Majlis Park', toStation: 'Shiv Vihar', fare: `${currencySymbol}60`, duration: '1h 30m' },
                ]
            };
        }
        if (input.bookingType === 'bike') {
            return {
                results: [
                    { name: 'Honda Activa', company: 'Royal Brothers', pricePerHour: `${currencySymbol}50/hr`, location: 'Goa', imageUrl: 'https://picsum.photos/seed/activa-scooter/400/300', aiHint: 'white scooter' },
                    { name: 'Royal Enfield Classic 350', company: 'Wheelstreet', pricePerHour: `${currencySymbol}120/hr`, location: 'Manali', imageUrl: 'https://picsum.photos/seed/enfield-bike/400/300', aiHint: 'motorcycle classic' },
                    { name: 'Bajaj Pulsar 150', company: 'ONN Bikes', pricePerHour: `${currencySymbol}70/hr`, location: 'Pune', imageUrl: 'https://picsum.photos/seed/pulsar-bike/400/300', aiHint: 'motorcycle sport' },
                ]
            };
        }
         if (input.bookingType === 'restaurant') {
            return {
                results: [
                    { name: 'Bukhara', cuisine: 'North Indian', priceRange: '$$$$', rating: 4.8, imageUrl: 'https://picsum.photos/seed/bukhara-restaurant/400/300', aiHint: 'indian restaurant interior' },
                    { name: 'Indian Accent', cuisine: 'Modern Indian', priceRange: '$$$$$', rating: 4.9, imageUrl: 'https://picsum.photos/seed/indian-accent/400/300', aiHint: 'modern restaurant food' },
                    { name: 'Saravana Bhavan', cuisine: 'South Indian', priceRange: '$$', rating: 4.5, imageUrl: 'https://picsum.photos/seed/saravana-bhavan/400/300', aiHint: 'restaurant dosa' },
                ]
            };
        }
         // Add more mock data for other types as needed
        return { results: [] };
    }
);


export type HandleBookingInput = z.infer<typeof HandleBookingInputSchema>;
const HandleBookingInputSchema = z.object({
  bookingType: BookingTypeSchema.describe(
      'The type of booking, e.g., "hotel", "flight", "car", "restaurant".'
    ),
  searchParams: z
    .record(z.any())
    .describe('The search parameters for the booking.'),
    currency: z.string().optional().describe('The currency to use for prices, e.g., "USD", "EUR", "INR". Default to USD if not provided.')
});

export type HandleBookingOutput = z.infer<typeof HandleBookingOutputSchema>;
const HandleBookingOutputSchema = z.object({
  results: z
    .array(AnyResultSchema)
    .describe(
      'A list of search results. The structure of each result depends on the bookingType.'
    ),
  error: z.string().optional(),
});


export async function handleBooking(
  input: HandleBookingInput
): Promise<HandleBookingOutput> {
  return handleBookingFlow(input);
}

const prompt = ai.definePrompt({
  name: 'handleBookingPrompt',
  tools: [findBookings],
  system: `You are an expert travel agent. Your task is to use the findBookings tool to search for the requested booking type based on the provided search parameters. You must always call the findBookings tool.`,
  input: { schema: HandleBookingInputSchema },
});

const handleBookingFlow = ai.defineFlow(
  {
    name: 'handleBookingFlow',
    inputSchema: HandleBookingInputSchema,
    outputSchema: HandleBookingOutputSchema,
  },
  async (input) => {
    try {
        const llmResponse = await prompt(input);
        const toolRequest = llmResponse.toolRequest();

        if (!toolRequest) {
          console.error("The AI model did not request any tools.");
          return { results: [], error: "The AI model could not process the booking request. Please try rephrasing your search." };
        }
        
        const toolResponse = await toolRequest;
        const toolOutput = toolResponse.tool?.("findBookings")?.output;
        
        if (toolOutput?.results) {
             return { results: toolOutput.results };
        }

        // Fallback or error handling if the tool doesn't respond as expected
        return { results: [], error: "Could not find any results for your search." };

    } catch (e: any) {
        console.error(e);
        if (e.message && (e.message.includes('503') || e.message.includes('Service Unavailable') || e.message.includes('overloaded'))) {
            return { results: [], error: "The booking service is temporarily overloaded. Please try again in a few moments." };
        }
        // For other errors, you might want to return a more generic error message
        return { results: [], error: "An unexpected error occurred while searching for bookings." };
    }
  }
);
