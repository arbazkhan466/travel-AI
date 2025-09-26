
'use server';
/**
 * @fileOverview An AI agent for generating highly detailed travel plans.
 *
 * - generateDetailedTripPlan - A function that generates a detailed trip plan.
 * - GenerateDetailedTripPlanInput - The input type for the function.
 * - GenerateDetailedTripPlanOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateDetailedTripPlanInputSchema = z.object({
  fromLocation: z.string().describe('The starting location of the trip.'),
  destinations: z.string().describe('A comma-separated list of desired destinations.'),
  startDate: z.string().describe('The start date of the trip in YYYY-MM-DD format.'),
  endDate: z.string().describe('The end date of the trip in YYYY-MM-DD format.'),
  budget: z.string().describe('The overall budget for the trip (e.g., "$1000", "Moderate", "Luxury").'),
  travelType: z.enum(['public transport', 'personal vehicle']).describe('The preferred mode of travel between cities.'),
  numberOfMembers: z.number().describe('The number of people traveling.'),
  transport: z.string().describe('Specific transport preferences (e.g., "window seat on plane", "prefer trains over buses").'),
  vegetarian: z.enum(['Yes', 'No']).describe('Whether the user has a vegetarian preference for food.'),
  emergencyContact: z.string().describe('An emergency contact number.'),
  hobbies: z.string().describe('A comma-separated list of the traveler\'s hobbies and interests.'),
});
export type GenerateDetailedTripPlanInput = z.infer<typeof GenerateDetailedTripPlanInputSchema>;

const GenerateDetailedTripPlanOutputSchema = z.object({
  plan: z.string().describe('A very detailed, day-by-day itinerary based on all the provided user preferences. If you cannot generate a plan, return an error message.'),
});
export type GenerateDetailedTripPlanOutput = z.infer<typeof GenerateDetailedTripPlanOutputSchema>;

export async function generateDetailedTripPlan(
  input: GenerateDetailedTripPlanInput
): Promise<GenerateDetailedTripPlanOutput> {
  return generateDetailedTripPlanFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateDetailedTripPlanPrompt',
  input: {schema: GenerateDetailedTripPlanInputSchema},
  output: {schema: GenerateDetailedTripPlanOutputSchema},
  prompt: `You are an expert travel agent who creates hyper-personalized itineraries. A user has provided very specific details for their upcoming trip. Generate the most optimal and detailed day-by-day travel plan based on every piece of information provided.

Trip Details:
- Origin: {{{fromLocation}}}
- Destinations: {{{destinations}}}
- Trip Dates: {{{startDate}}} to {{{endDate}}}
- Budget: {{{budget}}}
- Travel Style: {{{travelType}}}
- Group Size: {{{numberOfMembers}}} members
- Transport Preferences: {{{transport}}}
- Food Preference: {{{vegetarian}}}
- Hobbies & Interests: {{{hobbies}}}

Emergency Contact for reference (do not include in plan): {{{emergencyContact}}}

Create a comprehensive plan that includes specific activity suggestions, restaurant recommendations (considering dietary preferences), transport logistics between locations, and alternative options. Structure the output as a prioritized, point-by-point list for each day to make it easy to follow.`,
});

const generateDetailedTripPlanFlow = ai.defineFlow(
  {
    name: 'generateDetailedTripPlanFlow',
    inputSchema: GenerateDetailedTripPlanInputSchema,
    outputSchema: GenerateDetailedTripPlanOutputSchema,
  },
  async input => {
    try {
      const {output} = await prompt(input);
      if (!output) {
        return {
          plan: 'The AI model could not generate a detailed plan based on your inputs. Please try again with different details.',
        };
      }
      return output;
    } catch (e: any) {
      console.error(e);
      if (e.message) {
        if (e.message.includes('429') || e.message.includes('resource has been exhausted')) {
           return { plan: "The AI service is experiencing high demand. Please try again in a few moments." };
        }
        if (e.message.includes('503') || e.message.includes('Service Unavailable') || e.message.includes('overloaded')) {
            return { plan: "The AI service is temporarily unavailable. Please try again in a few moments." };
        }
      }
      return { plan: "An unexpected error occurred while generating the plan. Please try again." };
    }
  }
);
