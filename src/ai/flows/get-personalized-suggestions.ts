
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

const GetPersonalizedSuggestionsInputSchema = z.object({
  travelStyle: z.string().describe("The user's preferred travel style (e.g., 'luxury', 'backpacking', 'family-friendly')."),
  interests: z.string().describe("A comma-separated list of the user's interests (e.g., 'hiking, history, beaches')."),
});
export type GetPersonalizedSuggestionsInput = z.infer<typeof GetPersonalizedSuggestionsInputSchema>;


export const SuggestionSchema = z.object({
    title: z.string().describe("The catchy title for the travel suggestion."),
    description: z.string().describe("A short, compelling description of the destination or activity."),
    imageUrl: z.string().describe("A placeholder image URL from picsum.photos."),
    aiHint: z.string().describe("A two-word AI hint for the image (e.g., 'bali beach')."),
    tag: z.string().describe("A relevant tag for the suggestion (e.g., 'Adventure', 'Relaxation', 'Cultural')."),
});
export type Suggestion = z.infer<typeof SuggestionSchema>;


const GetPersonalizedSuggestionsOutputSchema = z.object({
  suggestions: z.array(SuggestionSchema).describe("A list of 3 personalized travel suggestions."),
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
  prompt: `You are an expert travel consultant. Based on the user's preferences, generate 3 unique and exciting travel suggestions.

User's Travel Style: {{{travelStyle}}}
User's Interests: {{{interests}}}

For each suggestion, provide a title, description, a picsum.photos URL for a relevant image, a two-word AI hint for the image, and a descriptive tag. Ensure the image URLs are dynamic and seeded differently for each suggestion.`,
});

const getPersonalizedSuggestionsFlow = ai.defineFlow(
  {
    name: 'getPersonalizedSuggestionsFlow',
    inputSchema: GetPersonalizedSuggestionsInputSchema,
    outputSchema: GetPersonalizedSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
