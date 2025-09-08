'use server';

/**
 * @fileOverview Provides suggestions for nearby hospitals and first aid tips.
 *
 * - getHealthAndFirstAidSuggestions - A function that provides health suggestions.
 * - HealthAndFirstAidSuggestionsInput - The input type for the getHealthAndFirstAidSuggestions function.
 * - HealthAndFirstAidSuggestionsOutput - The return type for the getHealthAndFirstAidSuggestions function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const HealthAndFirstAidSuggestionsInputSchema = z.object({
  location: z
    .string()
    .describe(
      'The current location of the user, can be city name, GPS coordinates, or address.'
    ),
  healthCondition: z
    .string()
    .optional()
    .describe('Optional: A description of the user\'s current health condition.'),
});
export type HealthAndFirstAidSuggestionsInput = z.infer<
  typeof HealthAndFirstAidSuggestionsInputSchema
>;

const HealthAndFirstAidSuggestionsOutputSchema = z.object({
  nearbyHospitals: z
    .array(z.string())
    .describe('A list of nearby hospitals and their contact information.'),
  firstAidTips: z
    .string()
    .describe('First aid tips based on the user\'s location and health condition.'),
});
export type HealthAndFirstAidSuggestionsOutput = z.infer<
  typeof HealthAndFirstAidSuggestionsOutputSchema
>;

export async function getHealthAndFirstAidSuggestions(
  input: HealthAndFirstAidSuggestionsInput
): Promise<HealthAndFirstAidSuggestionsOutput> {
  return getHealthAndFirstAidSuggestionsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'healthAndFirstAidPrompt',
  input: {schema: HealthAndFirstAidSuggestionsInputSchema},
  output: {schema: HealthAndFirstAidSuggestionsOutputSchema},
  prompt: `You are a helpful AI assistant providing health information.

  Based on the user's current location: {{{location}}}, provide a list of nearby hospitals and first aid tips.

  If the user provides information about their health condition: {{{healthCondition}}}, tailor the first aid tips to their specific condition.

  Output the nearby hospitals as a list of strings and the first aid tips as a single string.
  `,
});

const getHealthAndFirstAidSuggestionsFlow = ai.defineFlow(
  {
    name: 'getHealthAndFirstAidSuggestionsFlow',
    inputSchema: HealthAndFirstAidSuggestionsInputSchema,
    outputSchema: HealthAndFirstAidSuggestionsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
