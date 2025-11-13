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
    .describe('A list of nearby hospitals and their contact information. If you cannot find any, return an empty array.'),
  firstAidTips: z
    .string()
    .describe('First aid tips based on the user\'s location and health condition. If you cannot generate tips, return an error message.'),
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
    try {
      const {output} = await prompt(input);
      if (!output) {
        return {
          nearbyHospitals: [],
          firstAidTips: 'The AI model could not generate health suggestions. Please try again.',
        };
      }
      return output;
    } catch (e: any) {
      console.error(e);
      let errorMessage = 'An unexpected error occurred. Please try again.';
      if (e.message) {
        if (e.message.includes('429') || e.message.includes('resource has been exhausted')) {
          errorMessage = 'The AI service is experiencing high demand. Please try again in a few moments.';
        } else if (e.message.includes('503') || e.message.includes('Service Unavailable') || e.message.includes('overloaded')) {
          errorMessage = 'The AI service is temporarily unavailable or overloaded. Please try again in a few moments.';
        }
      }
      return { nearbyHospitals: [], firstAidTips: errorMessage };
    }
  }
);
