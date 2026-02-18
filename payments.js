import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database/db.js';
import { stripeService } from '../services/stripeService.js';
import { emailService } from '../services/emailService.js';
import { smsService } from '../services/smsService.js';
import Stripe from 'stripe';

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// POST /payments/create-checkout
router.post('/create-checkout', async (req, res) => {
  try {
    const { subscriptionType, userId } = req.body;

    if (!subscriptionType) {
      return res.status(400).json({ error: 'subscriptionType is required' });
    }

    if (!['buyer_premium', 'broker_monthly'].includes(subscriptionType)) {
      return res.status(400).json({ error: 'Invalid subscription type' });
    }

    // Get user for email
    const user = userId ? db.getUser(userId) : null;
    const userEmail = user?.email || '';

    // Build success and cancel URLs
    const baseUrl = process.env.APP_URL || 'http://localhost:5173';
    const successUrl = `${baseUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${baseUrl}/payment-cancel`;

    // Create Stripe checkout session
    const result = await stripeService.createCheckoutSession(
      subscriptionType,
      successUrl,
      cancelUrl
    );

    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }

    const session = result.session;

    // Store session info in database
    db.saveSession(session.id, {
      sessionId: session.id,
      userId: userId,
      subscriptionType: subscriptionType,
      amount: session.amount_total,
      status: session.payment_status,
      customerEmail: userEmail
    });

    res.json({
      url: session.url,
      sessionId: session.id
    });
  } catch (error) {
    console.error('Create checkout error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /payments/session-status/:sessionId
router.get('/session-status/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' });
    }

    // Get session from Stripe
    const result = await stripeService.getSessionDetails(sessionId);
    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }

    const session = result.session;

    // Get stored session info
    const storedSession = db.getSession(sessionId);

    res.json({
      status: session.payment_status,
      amountTotal: session.amount_total,
      customerEmail: session.customer_details?.email || storedSession?.customerEmail,
      subscriptionType: storedSession?.subscriptionType,
      sessionId: sessionId
    });
  } catch (error) {
    console.error('Get session status error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /payments/cancel-subscription
router.post('/cancel-subscription', async (req, res) => {
  try {
    const { subscriptionId, userId } = req.body;

    if (!subscriptionId) {
      return res.status(400).json({ error: 'subscriptionId is required' });
    }

    // Verify user owns subscription (if userId provided)
    if (userId) {
      const user = db.getUser(userId);
      if (!user || user.subscriptionId !== subscriptionId) {
        return res.status(403).json({ error: 'Unauthorized' });
      }
    }

    // Cancel subscription in Stripe
    const result = await stripeService.cancelSubscription(subscriptionId);
    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }

    // Update user in database
    if (userId) {
      const user = db.getUser(userId);
      db.updateUser(userId, {
        subscriptionStatus: 'cancelled',
        subscriptionEndDate: new Date().toISOString()
      });

      // Send cancellation confirmation email
      if (user.email) {
        await emailService.sendCancellationConfirmation(user.email, user.subscriptionType);
      }

      // Send cancellation SMS if phone exists
      if (user.phone) {
        await smsService.sendCancellationSMS(user.phone, user.subscriptionType);
      }
    }

    res.json({
      status: 'cancelled',
      subscriptionId: subscriptionId
    });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /payments/webhook
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    console.error('Webhook signature verification failed:', error);
    return res.status(400).send(`Webhook Error: ${error.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const storedSession = db.getSession(session.id);

        if (storedSession && storedSession.userId) {
          const user = db.getUser(storedSession.userId);
          if (user) {
            // Calculate subscription end date
            const endDate = new Date();
            if (storedSession.subscriptionType === 'buyer_premium') {
              // One-time purchase, set expiry to 1 year
              endDate.setFullYear(endDate.getFullYear() + 1);
            } else {
              // Monthly subscription, set to 1 month
              endDate.setMonth(endDate.getMonth() + 1);
            }

            // Update user subscription
            db.updateUser(storedSession.userId, {
              subscriptionStatus: 'active',
              subscriptionId: session.subscription || session.id,
              subscriptionType: storedSession.subscriptionType,
              subscriptionEndDate: endDate.toISOString(),
              lastPaymentDate: new Date().toISOString()
            });

            // Send payment confirmation email
            if (user.email) {
              await emailService.sendPaymentConfirmation(
                user.email,
                storedSession.subscriptionType,
                session.amount_total,
                endDate.toISOString()
              );
            }
          }
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object;
        // Find user by subscription ID and update status
        for (const user of Array.from(db.userStore?.values?.() || [])) {
          if (user.subscriptionId === subscription.id) {
            const status = subscription.status === 'active' ? 'active' : 'inactive';
            db.updateUser(user.id, {
              subscriptionStatus: status
            });
            break;
          }
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        // Find user by subscription ID and mark as cancelled
        for (const user of Array.from(db.userStore?.values?.() || [])) {
          if (user.subscriptionId === subscription.id) {
            db.updateUser(user.id, {
              subscriptionStatus: 'cancelled',
              subscriptionEndDate: new Date().toISOString()
            });
            break;
          }
        }
        break;
      }

      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
