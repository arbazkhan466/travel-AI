'use server';
/**
 * @fileOverview An AI agent for generating interactive travel plans.
 *
 * - generateInteractiveTravelPlan - A function that generates a day-wise interactive travel plan.
 * - GenerateInteractiveTravelPlanInput - The input type for the generateInteractiveTravelPlan function.
 * - GenerateInteractiveTravelPlanOutput - The return type for the generateInteractiveTravelPlan function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateInteractiveTravelPlanInputSchema = z.object({
  destination: z.string().describe('The destination for the travel plan.'),
  duration: z.number().describe('The duration of the trip in days.'),
  interests: z.string().describe('The interests of the traveler.'),
  budget: z.string().describe('The budget for the trip.'),
});
export type GenerateInteractiveTravelPlanInput = z.infer<
  typeof GenerateInteractiveTravelPlanInputSchema
>;

const GenerateInteractiveTravelPlanOutputSchema = z.object({
  plan: z.string().describe('The generated day-wise interactive travel plan. If you cannot generate a plan, return an error message.'),
});
export type GenerateInteractiveTravelPlanOutput = z.infer<
  typeof GenerateInteractiveTravelPlanOutputSchema
>;

export async function generateInteractiveTravelPlan(
  input: GenerateInteractiveTravelPlanInput
): Promise<GenerateInteractiveTravelPlanOutput> {
  return generateInteractiveTravelPlanFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateInteractiveTravelPlanPrompt',
  input: {schema: GenerateInteractiveTravelPlanInputSchema},
  output: {schema: GenerateInteractiveTravelPlanOutputSchema},
  prompt: `You are an expert travel planner. Generate a day-wise interactive travel plan for a trip to {{{destination}}} for {{{duration}}} days, considering the traveler's interests which are {{{interests}}} and budget is {{{budget}}}. The plan should include a dynamic Google Map overlay, weather/outfit suggestions, hidden gems, food suggestions, transport switch, and safety index for each day. Return the plan in a detailed, well-formatted manner.`,
});

const generateInteractiveTravelPlanFlow = ai.defineFlow(
  {
    name: 'generateInteractiveTravelPlanFlow',
    inputSchema: GenerateInteractiveTravelPlanInputSchema,
    outputSchema: GenerateInteractiveTravelPlanOutputSchema,
  },
  async input => {
    try {
      const {output} = await prompt(input);
      if (!output) {
        return {
          plan: 'The AI model could not generate an interactive plan based on your inputs. Please try again.',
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
            return { plan: "The AI service is temporarily unavailable or overloaded. Please try again in a few moments." };
        }
      }
      return { plan: "An unexpected error occurred while generating the plan. Please try again." };
    }
  }
);
