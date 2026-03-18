import Stripe from 'stripe';

let stripeInstance: Stripe | null = null;

/**
 * Returns the Stripe client. Throws only when a Stripe-dependent feature is used
 * and STRIPE_SECRET_KEY is not set, so the server can start without it.
 */
export function getStripe(): Stripe {
  if (!stripeInstance) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      throw new Error(
        'STRIPE_SECRET_KEY is not set. Add it to your .env to use payments.'
      );
    }
    stripeInstance = new Stripe(key);
  }
  return stripeInstance;
}
