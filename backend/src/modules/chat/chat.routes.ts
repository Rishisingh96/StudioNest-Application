import { Router } from 'express';
import { ChatController } from './chat.controller';

const router = Router();

// Support both /api/chat and /api/chat/chat
router.post('/', ChatController.chatWithAI);
router.post('/chat', ChatController.chatWithAI);

export default router;
