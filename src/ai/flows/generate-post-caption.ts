
'use server';
/**
 * @fileOverview An AI agent for generating social media post captions.
 *
 * - generatePostCaption - A function that generates a caption for a given photo.
 * - GeneratePostCaptionInput - The input type for the generatePostCaption function.
 * - GeneratePostCaptionOutput - The return type for the generatePostcaption function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GeneratePostCaptionInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a travel scene, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type GeneratePostCaptionInput = z.infer<
  typeof GeneratePostCaptionInputSchema
>;

const GeneratePostCaptionOutputSchema = z.object({
  caption: z
    .string()
    .describe(
      'A short, engaging, and relevant social media caption for the photo, including 2-3 relevant hashtags. If a caption cannot be generated, return an error message.'
    ),
});
export type GeneratePostCaptionOutput = z.infer<
  typeof GeneratePostCaptionOutputSchema
>;

export async function generatePostCaption(
  input: GeneratePostCaptionInput
): Promise<GeneratePostCaptionOutput> {
  return generatePostCaptionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generatePostCaptionPrompt',
  input: {schema: GeneratePostCaptionInputSchema},
  output: {schema: GeneratePostCaptionOutputSchema},
  prompt: `You are an expert social media manager for a travel influencer. Your task is to write a short, engaging, and witty caption for a travel photo.

The caption should be under 280 characters and include 2-3 relevant hashtags. Analyze the provided image and generate a caption that captures the essence of the moment.

Photo: {{media url=photoDataUri}}`,
});

const generatePostCaptionFlow = ai.defineFlow(
  {
    name: 'generatePostCaptionFlow',
    inputSchema: GeneratePostCaptionInputSchema,
    outputSchema: GeneratePostCaptionOutputSchema,
  },
  async input => {
    try {
      const {output} = await prompt(input);
      if (!output) {
        return {
          caption: 'Could not generate a caption for this image. Please try again.',
        };
      }
      return output;
    } catch (e: any) {
      console.error(e);
      if (e.message) {
        if (e.message.includes('429') || e.message.includes('resource has been exhausted')) {
           return { caption: "The AI service is experiencing high demand. Please try again in a few moments." };
        }
        if (e.message.includes('503') || e.message.includes('Service Unavailable') || e.message.includes('overloaded')) {
            return { caption: "The AI service is temporarily unavailable or overloaded. Please try again in a few moments." };
        }
      }
      return { caption: "An unexpected error occurred while generating the caption. Please try again." };
    }
  }
);
