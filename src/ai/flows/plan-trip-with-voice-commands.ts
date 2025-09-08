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
  itinerary: z.string().describe('The generated travel itinerary.'),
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
    const {output} = await prompt(input);
    return output!;
  }
);
