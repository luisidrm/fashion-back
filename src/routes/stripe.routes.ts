import { Router } from 'express';
import { handleWebhook } from '../controllers/stripe.controller';

const router = Router();

// Raw body is applied in app.ts specifically for this route
router.post('/webhook', handleWebhook);

export default router;