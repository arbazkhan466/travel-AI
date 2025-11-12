
import { config } from 'dotenv';
config();

import '@/ai/flows/get-health-and-first-aid-suggestions.ts';
import '@/ai/flows/plan-trip-with-voice-commands.ts';
import '@/ai/flows/generate-personalized-itinerary.ts';
import '@/ai/flows/generate-interactive-travel-plan.ts';
import '@/ai/flows/handle-booking.ts';
import '@/ai/flows/generate-post-caption.ts';
import '@/ai/flows/get-personalized-suggestions.ts';
import '@/ai/flows/generate-detailed-trip-plan.ts';
import '@/ai/flows/suggest-username.ts';


// @ts-ignore
import type {} from '@/ai/schemas.ts';

    