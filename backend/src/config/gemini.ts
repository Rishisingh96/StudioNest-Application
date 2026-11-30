import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from './env';

const apiKey = env.GEMINI_API_KEY || '';
if (!apiKey) {
  console.warn('[Gemini] Missing GEMINI_API_KEY. AI chat endpoint will not respond correctly.');
}

export const genAI = new GoogleGenerativeAI(apiKey);
