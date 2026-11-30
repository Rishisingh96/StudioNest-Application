import { genAI } from '../../config/gemini';
import { env } from '../../config/env';

export class ChatService {
  static async generateChatResponse(message: string): Promise<string> {
    if (!env.GEMINI_API_KEY || env.GEMINI_API_KEY === 'mock_gemini_key') {
      return (
        "Hello! I am StudioNest Assistant. I can help you with photo printing, " +
        "custom albums (Karizma, Canvera, Flush Mount), document printing, and orders. " +
        "How can I assist you today?"
      );
    }

    try {
      const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
      });

      const prompt = `
You are an AI assistant for StudioNest, a multi-service studio platform.
StudioNest offers: document printing (notes printing, photocopy, lamination),
photo printing, photo album creation (Karizma, Canvera, Flush Mount, Matte, Glossy albums),
event printing (banners, posters, invitations), custom gift printing,
and an online shop for products.
Help users with service pricing, ordering, album types, printing options,
order tracking, and general questions about the platform.
Keep answers short, friendly, and helpful.

User: ${message}
`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.warn('Gemini Service Warning:', error);
      return (
        "Thank you for contacting StudioNest! Our team is available to help with albums, " +
        "printing, and orders. Please contact support if you need immediate assistance."
      );
    }
  }
}
