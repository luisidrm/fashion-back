"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleWebhook = void 0;
const stripe_1 = __importDefault(require("stripe"));
const prisma_1 = __importDefault(require("../config/prisma"));
const stripe = new stripe_1.default(process.env.STRIPE_SECRET_KEY);
const handleWebhook = async (req, res, next) => {
    const sig = req.headers['stripe-signature'];
    let event;
    try {
        event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    }
    catch (err) {
        console.error('Webhook signature verification failed:', err);
        res.status(400).send('Webhook error');
        return;
    }
    try {
        switch (event.type) {
            case 'payment_intent.succeeded': {
                const intent = event.data.object;
                await prisma_1.default.order.update({
                    where: { stripePaymentIntentId: intent.id },
                    data: { status: 'PAID' },
                });
                console.log(`✅ Order paid: ${intent.id}`);
                break;
            }
            case 'payment_intent.payment_failed': {
                const intent = event.data.object;
                await prisma_1.default.order.update({
                    where: { stripePaymentIntentId: intent.id },
                    data: { status: 'CANCELLED' },
                });
                console.log(`❌ Payment failed: ${intent.id}`);
                break;
            }
            default:
                console.log(`Unhandled event type: ${event.type}`);
        }
        res.json({ received: true });
    }
    catch (err) {
        next(err);
    }
};
exports.handleWebhook = handleWebhook;
//# sourceMappingURL=stripe.controller.js.map