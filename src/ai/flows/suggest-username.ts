
'use server';
/**
 * @fileOverview An AI agent for suggesting creative usernames.
 *
 * - suggestUsername - A function that suggests usernames.
 * - SuggestUsernameInput - The input type for the suggestUsername function.
 * - SuggestUsernameOutput - The return type for the suggestUsername function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestUsernameInputSchema = z.object({
  name: z.string().describe("The user's full name."),
  interests: z.string().optional().describe("A comma-separated list of the user's interests (e.g., 'hiking, photography')."),
});
export type SuggestUsernameInput = z.infer<typeof SuggestUsernameInputSchema>;

const SuggestUsernameOutputSchema = z.object({
  usernames: z.array(z.string()).describe("A list of 5 creative and unique username suggestions. The usernames must start with a letter and contain only letters, numbers, and underscores. They should be between 4 and 15 characters long."),
  error: z.string().optional().describe("An error message if suggestions could not be generated."),
});
export type SuggestUsernameOutput = z.infer<typeof SuggestUsernameOutputSchema>;

export async function suggestUsername(
  input: SuggestUsernameInput
): Promise<SuggestUsernameOutput> {
  return suggestUsernameFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestUsernamePrompt',
  input: {schema: SuggestUsernameInputSchema},
  output: {schema: SuggestUsernameOutputSchema},
  prompt: `You are an expert at creating cool and memorable usernames for a travel app. Based on the user's name and interests, generate 5 username suggestions.

User's Name: {{{name}}}
User's Interests: {{{interests}}}

Rules for usernames:
- Must be unique and creative.
- Must be between 4 and 15 characters.
- Must start with a letter.
- Can only contain letters (a-z), numbers (0-9), and underscores (_).
- Should be lowercase.

Examples: travel_bug, wanderer_jane, pixel_pioneer, globe_trotter

Generate 5 usernames now.`,
});

const suggestUsernameFlow = ai.defineFlow(
  {
    name: 'suggestUsernameFlow',
    inputSchema: SuggestUsernameInputSchema,
    outputSchema: SuggestUsernameOutputSchema,
  },
  async input => {
    try {
      const {output} = await prompt(input);
      if (!output || !output.usernames) {
        return { usernames: [], error: "The AI model could not generate usernames. Please try again." };
      }
      // Additional cleanup to ensure compliance
      const cleanedUsernames = output.usernames.map(u => 
          u.toLowerCase()
           .replace(/\s+/g, '_')
           .replace(/[^a-z0-9_]/g, '')
           .substring(0, 15)
      ).filter(u => /^[a-zA-Z][a-zA-Z0-9_]{3,14}$/.test(u));

      return { usernames: [...new Set(cleanedUsernames)] }; // Return unique usernames
    } catch (e: any) {
        console.error(e);
        let errorMessage = 'An unexpected error occurred while suggesting usernames.';
        if (e.message) {
            if (e.message.includes('429') || e.message.includes('resource has been exhausted')) {
                errorMessage = 'The AI service is experiencing high demand. Please try again in a few moments.';
            } else if (e.message.includes('503') || e.message.includes('Service Unavailable') || e.message.includes('overloaded')) {
                errorMessage = 'The AI service is temporarily unavailable. Please try again in a few moments.';
            }
        }
        return { usernames: [], error: errorMessage };
    }
  }
);
