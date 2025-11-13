'use server';
/**
 * @fileOverview A voice command trip planner AI agent.
 *
 * - planTripWithVoiceCommands - A function that handles the trip planning process using voice commands.
 * - PlanTripWithVoiceCommandsInput - The input type for the planTripWithVoiceCommands function.
 * - PlanTripWithVoiceCommandsOutput - The return type for the planTripWithVoiceCommands function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PlanTripWithVoiceCommandsInputSchema = z.object({
  voiceCommand: z.string().describe('The voice command for planning a trip.'),
});
export type PlanTripWithVoiceCommandsInput = z.infer<typeof PlanTripWithVoiceCommandsInputSchema>;

const PlanTripWithVoiceCommandsOutputSchema = z.object({
  itinerary: z.string().describe('The generated travel itinerary. If you cannot generate an itinerary, return an error message.'),
});
export type PlanTripWithVoiceCommandsOutput = z.infer<typeof PlanTripWithVoiceCommandsOutputSchema>;

export async function planTripWithVoiceCommands(
  input: PlanTripWithVoiceCommandsInput
): Promise<PlanTripWithVoiceCommandsOutput> {
  return planTripWithVoiceCommandsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'planTripWithVoiceCommandsPrompt',
  input: {schema: PlanTripWithVoiceCommandsInputSchema},
  output: {schema: PlanTripWithVoiceCommandsOutputSchema},
  prompt: `You are a travel planning expert. Please generate a detailed travel itinerary based on the following voice command: {{{voiceCommand}}}. The itinerary should include destinations, activities, and estimated costs.`,
});

const planTripWithVoiceCommandsFlow = ai.defineFlow(
  {
    name: 'planTripWithVoiceCommandsFlow',
    inputSchema: PlanTripWithVoiceCommandsInputSchema,
    outputSchema: PlanTripWithVoiceCommandsOutputSchema,
  },
  async input => {
    try {
      const {output} = await prompt(input);
      if (!output) {
        return {
          itinerary: 'The AI model could not understand your voice command. Please try again.',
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
      return { itinerary: "An unexpected error occurred while processing your command. Please try again." };
    }
  }
);
