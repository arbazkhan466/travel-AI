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
    airline: z.string(),
    flightNumber: z.string(),
    departureTime: z.string(),
    arrivalTime: z.string(),
    price: z.string(),
    duration: z.string(),
});


export const HandleBookingInputSchema = z.object({
  bookingType: z
    .string()
    .describe(
      'The type of booking, e.g., "hotel", "flight", "car", "restaurant".'
    ),
  searchParams: z
    .record(z.any())
    .describe('The search parameters for the booking.'),
});
export type HandleBookingInput = z.infer<typeof HandleBookingInputSchema>;

export const HandleBookingOutputSchema = z.object({
  results: z
    .array(z.union([HotelResultSchema, FlightResultSchema])) // Extend with other result types as needed
    .describe(
      'A list of search results. The structure of each result depends on the bookingType.'
    ),
});
export type HandleBookingOutput = z.infer<typeof HandleBookingOutputSchema>;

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
Search Parameters:
{{#each searchParams}}
- {{@key}}: {{{this}}}
{{/each}}

Based on the booking type, find 3 relevant results.
- For hotels, return HotelResult objects.
- For flights, return FlightResult objects.
- For all image URLs, use a placeholder from picsum.photos.
- For the aiHint, provide a short, two-word description of the image.

Return the results in the specified JSON format.`,
});

const handleBookingFlow = ai.defineFlow(
  {
    name: 'handleBookingFlow',
    inputSchema: HandleBookingInputSchema,
    outputSchema: HandleBookingOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
