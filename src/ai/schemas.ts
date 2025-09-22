import {z} from 'genkit';

export const SuggestionSchema = z.object({
    title: z.string().describe("The catchy title for the travel suggestion."),
    description: z.string().describe("A short, compelling description of the destination or activity."),
    imageUrl: z.string().describe("A placeholder image URL from picsum.photos."),
    aiHint: z.string().describe("A two-word AI hint for the image (e.g., 'bali beach')."),
    tag: z.string().describe("A relevant tag for the suggestion (e.g., 'Adventure', 'Relaxation', 'Cultural')."),
});
export type Suggestion = z.infer<typeof SuggestionSchema>;
