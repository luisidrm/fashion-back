import { Request, Response, NextFunction } from 'express';
import Stripe from 'stripe';
import prisma from '../config/prisma';
import { getStripe } from '../config/stripe';

export const handleWebhook = async (req: Request, res: Response, next: NextFunction) => {
  const sig = req.headers['stripe-signature'];
  const stripe = getStripe();

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig!,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    res.status(400).send('Webhook error');
    return;
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const intent = event.data.object as Stripe.PaymentIntent;
        await prisma.order.update({
          where: { stripePaymentIntentId: intent.id },
          data:  { status: 'PAID' },
        });
        console.log(`✅ Order paid: ${intent.id}`);
        break;
      }
      case 'payment_intent.payment_failed': {
        const intent = event.data.object as Stripe.PaymentIntent;
        await prisma.order.update({
          where: { stripePaymentIntentId: intent.id },
          data:  { status: 'CANCELLED' },
        });
        console.log(`❌ Payment failed: ${intent.id}`);
        break;
      }
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
};