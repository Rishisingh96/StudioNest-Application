import { Request, Response, NextFunction } from 'express';
import { ChatService } from './chat.service';
import { BadRequestError } from '../../utils/appError';

export class ChatController {
  static async chatWithAI(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { message } = req.body;
      if (!message || typeof message !== 'string') {
        throw new BadRequestError('Message is required');
      }

      const reply = await ChatService.generateChatResponse(message);
      res.status(200).json({ reply });
    } catch (error) {
      next(error);
    }
  }
}
