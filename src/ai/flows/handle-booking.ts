
'use server';
/**
 * @fileOverview An AI agent for handling various booking requests.
 *
 * - handleBooking - A function that simulates searching and booking for flights, hotels, etc.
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
    priceRange: z.string().describe("The price range, e.g., '$$' or '$$$'."),
    rating: z.number().describe("The customer rating out of 5."),
    imageUrl: z.string().describe("A placeholder image URL for the restaurant."),
    aiHint: z.string().describe('An AI hint for the image, e.g., "restaurant interior".'),
});

async function saveBookings(bookings: any[]) {
    // In a real app, this would save to Firestore.
    console.log(`Simulating save for ${bookings.length} booking(s):`, bookings);
    // You could loop and save each one, returning their new IDs.
    const bookingIds = bookings.map(() => `mock_${Math.random().toString(36).substring(7)}`);
    return { success: true, bookingIds };
}


export type HandleBookingInput = z.infer<typeof HandleBookingInputSchema>;
const HandleBookingInputSchema = z.object({
  bookingType: z
    .enum([ "hotel", "flight", "car", "restaurant", "train", "bus", "metro", "bike", "activities", "packages" ])
    .describe(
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
    .array(z.union([HotelResultSchema, FlightResultSchema, CarResultSchema, TrainResultSchema, BusResultSchema, MetroResultSchema, BikeResultSchema, RestaurantResultSchema])) // Extend with other result types as needed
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
  input: {schema: HandleBookingInputSchema},
  output: {schema: HandleBookingOutputSchema},
  prompt: `You are a booking agent for a travel super-app. Your task is to find and return a list of available options based on the user's search criteria.

Booking Type: {{{bookingType}}}
Currency for prices: {{#if currency}}{{{currency}}}{{else}}USD{{/if}}
Search Parameters:
{{#each searchParams}}
- {{@key}}: {{{this}}}
{{/each}}

Based on the booking type, find 3 relevant results.
- For hotels, return HotelResult objects.
- For flights, return FlightResult objects.
- For cars, return CarResult objects.
- For trains, return TrainResult objects.
- For buses, return BusResult objects.
- For metro, return MetroResult objects.
- For bikes, return BikeResult objects.
- For restaurants, return RestaurantResult objects.
- For all image URLs, use a placeholder from picsum.photos.
- For the aiHint, provide a short, two-word description of the image.
- **Important**: All prices (price, pricePerDay, pricePerHour, fare, etc.) must be in the specified currency: {{#if currency}}{{{currency}}}{{else}}USD{{/if}}.

Return the final list of results in the specified JSON format.`,
});

const handleBookingFlow = ai.defineFlow(
  {
    name: 'handleBookingFlow',
    inputSchema: HandleBookingInputSchema,
    outputSchema: HandleBookingOutputSchema,
  },
  async input => {
    try {
        const {output} = await prompt(input);
        if (output && output.results) {
            // Simulate saving the bookings to a database after generation.
            await saveBookings(output.results);
        }
        return output || { results: [] };
    } catch (e: any) {
        console.error(e);
        if (e.message.includes('503 Service Unavailable') || e.message.includes('overloaded')) {
            return { results: [], error: "The booking service is temporarily overloaded. Please try again in a few moments." };
        }
        // For other errors, you might want to return a more generic error message
        return { results: [], error: "An unexpected error occurred while searching for bookings." };
    }
  }
);
