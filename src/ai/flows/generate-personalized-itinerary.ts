// src/ai/flows/generate-personalized-itinerary.ts
'use server';

/**
 * @fileOverview Generates personalized travel itineraries based on user preferences and destination.
 *
 * - generatePersonalizedItinerary - A function that generates personalized travel itineraries.
 * - GeneratePersonalizedItineraryInput - The input type for the generatePersonalizedItinerary function.
 * - GeneratePersonalizedItineraryOutput - The return type for the generatePersonalizedItinerary function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GeneratePersonalizedItineraryInputSchema = z.object({
  destination: z.string().describe('The desired destination for the trip.'),
  preferences: z.string().describe('The user’s preferences for the trip, including interests, budget, and travel style.'),
  duration: z.number().describe('The duration of the trip in days.'),
});
export type GeneratePersonalizedItineraryInput = z.infer<typeof GeneratePersonalizedItineraryInputSchema>;

const GeneratePersonalizedItineraryOutputSchema = z.object({
  itinerary: z.string().describe('A detailed travel itinerary including daily activities, accommodations, and transportation suggestions. If you cannot generate an itinerary, return an error message.'),
});
export type GeneratePersonalizedItineraryOutput = z.infer<typeof GeneratePersonalizedItineraryOutputSchema>;

export async function generatePersonalizedItinerary(input: GeneratePersonalizedItineraryInput): Promise<GeneratePersonalizedItineraryOutput> {
  return generatePersonalizedItineraryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generatePersonalizedItineraryPrompt',
  input: {schema: GeneratePersonalizedItineraryInputSchema},
  output: {schema: GeneratePersonalizedItineraryOutputSchema},
  prompt: `You are a travel expert. Generate a personalized travel itinerary for the user based on their preferences and the destination.

Destination: {{{destination}}}
Preferences: {{{preferences}}}
Duration: {{{duration}}} days

Itinerary:`,
});

const generatePersonalizedItineraryFlow = ai.defineFlow(
  {
    name: 'generatePersonalizedItineraryFlow',
    inputSchema: GeneratePersonalizedItineraryInputSchema,
    outputSchema: GeneratePersonalizedItineraryOutputSchema,
  },
  async input => {
    try {
      const {output} = await prompt(input);
      if (!output) {
        return {
          itinerary: 'The AI model could not generate an itinerary based on your inputs. Please try again.',
        };
      }
      return output;
    } catch (e: any) {
      console.error(e);
      if (e.message) {
        if (e.message.includes('429') || e.message.includes('resource has been exhausted')) {
           return { itinerary: "The AI service is experiencing high demand. Please try again in a few moments." };
        }
        if (e.message.includes('503') || e.message.includes('Service Unavailable') || e.message.includes('overloaded')) {
            return { itinerary: "The AI service is temporarily unavailable or overloaded. Please try again in a few moments." };
        }
      }
      return { itinerary: "An unexpected error occurred while generating the itinerary. Please try again." };
    }
  }
);
