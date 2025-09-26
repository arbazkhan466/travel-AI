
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

For each suggestion, provide a title, description, a picsum.photos URL for a relevant image, a two-word AI hint for the image, and a descriptive tag (e.g., 'Festival', 'Event', 'Seasonal'). Ensure the image URLs are dynamic and seeded differently for each suggestion.`,
});

const getPersonalizedSuggestionsFlow = ai.defineFlow(
  {
    name: 'getPersonalizedSuggestionsFlow',
    inputSchema: GetPersonalizedSuggestionsInputSchema,
    outputSchema: GetPersonalizedSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      return { suggestions: [] };
    }
    return output;
  }
);

