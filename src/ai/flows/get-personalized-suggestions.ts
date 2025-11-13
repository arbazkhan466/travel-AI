
'use server';
/**
 * @fileOverview An AI agent for generating personalized travel suggestions.
 *
 * - getPersonalizedSuggestions - A function that returns tailored travel ideas.
 * - GetPersonalizedSuggestionsInput - The input type for the function.
 * - GetPersonalizedSuggestionsOutput - The return type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { SuggestionSchema } from '@/ai/schemas';

const GetPersonalizedSuggestionsInputSchema = z.object({
  travelStyle: z.string().describe("The user's preferred travel style (e.g., 'luxury', 'backpacking', 'family-friendly')."),
  interests: z.string().describe("A comma-separated list of the user's interests (e.g., 'hiking, history, beaches')."),
  currentLocation: z.string().optional().describe("The user's current city and country (e.g., 'Mysore, India')."),
  currentDate: z.string().optional().describe("The current date in YYYY-MM-DD format."),
});
export type GetPersonalizedSuggestionsInput = z.infer<typeof GetPersonalizedSuggestionsInputSchema>;

const GetPersonalizedSuggestionsOutputSchema = z.object({
  suggestions: z.array(SuggestionSchema).describe("A list of 3 personalized travel suggestions. If you cannot generate suggestions, return an empty array."),
  error: z.string().optional().describe("An error message if suggestions could not be generated."),
});
export type GetPersonalizedSuggestionsOutput = z.infer<typeof GetPersonalizedSuggestionsOutputSchema>;

export async function getPersonalizedSuggestions(
  input: GetPersonalizedSuggestionsInput
): Promise<GetPersonalizedSuggestionsOutput> {
  return getPersonalizedSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'getPersonalizedSuggestionsPrompt',
  input: {schema: GetPersonalizedSuggestionsInputSchema},
  output: {schema: GetPersonalizedSuggestionsOutputSchema},
  prompt: `You are an expert travel consultant providing hyper-relevant, real-time suggestions. Your task is to generate 3 unique and exciting travel suggestions based on the user's preferences, current location, and date.

You MUST follow this strict order of prioritization for your suggestions:
1.  **Local First:** Your top priority is to find suggestions for local events, festivals, or time-sensitive activities happening on or around the current date in the user's immediate location.
2.  **National Second:** If no relevant local events are available, provide suggestions for travel within the user's current country.
3.  **International Last:** If neither local nor national options are compelling, suggest international travel destinations that align with the user's interests and travel style.

User's Travel Style: {{{travelStyle}}}
User's Interests: {{{interests}}}
User's Current Location: {{{currentLocation}}}
Current Date: {{{currentDate}}}

For each suggestion, provide a title, a short description, and a tag (e.g., 'Festival', 'Event', 'Seasonal').
Most importantly, you MUST provide a valid, well-formed image URL from picsum.photos using the format 'https://picsum.photos/seed/your_seed/600/400'. The URL must be a non-empty string.
Also provide a two-word AI hint for the image.`,
});

const getPersonalizedSuggestionsFlow = ai.defineFlow(
  {
    name: 'getPersonalizedSuggestionsFlow',
    inputSchema: GetPersonalizedSuggestionsInputSchema,
    outputSchema: GetPersonalizedSuggestionsOutputSchema,
  },
  async input => {
    try {
      const {output} = await prompt(input);
      if (!output) {
        return { suggestions: [], error: "The AI model could not generate suggestions. Please try again." };
      }
      return output;
    } catch (e: any) {
      console.error(e);
      let errorMessage = 'An unexpected error occurred while getting suggestions.';
      if (e.message) {
        if (e.message.includes('429') || e.message.includes('resource has been exhausted')) {
          errorMessage = 'The AI service is experiencing high demand. Please try again in a few moments.';
        } else if (e.message.includes('503') || e.message.includes('Service Unavailable') || e.message.includes('overloaded')) {
          errorMessage = 'The AI service is temporarily unavailable. Please try again in a few moments.';
        }
      }
      return { suggestions: [], error: errorMessage };
    }
  }
);
