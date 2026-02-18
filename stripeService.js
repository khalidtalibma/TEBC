import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export const stripeService = {
  createCheckoutSession: async (subscriptionType, successUrl, cancelUrl) => {
    try {
      const lineItems = [];

      if (subscriptionType === 'buyer_premium') {
        lineItems.push({
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Buyer Premium',
              description: 'One-time premium access for buyers'
            },
            unit_amount: 2000 // $20.00
          },
          quantity: 1
        });
      } else if (subscriptionType === 'broker_monthly') {
        lineItems.push({
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Broker Monthly',
              description: 'Monthly subscription for brokers'
            },
            unit_amount: 2500, // $25.00
            recurring: {
              interval: 'month'
            }
          },
          quantity: 1
        });
      } else {
        throw new Error('Invalid subscription type');
      }

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: lineItems,
        mode: subscriptionType === 'buyer_premium' ? 'payment' : 'subscription',
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: {
          subscriptionType: subscriptionType
        }
      });

      return { success: true, session };
    } catch (error) {
      console.error('Stripe session creation error:', error);
      return { success: false, error: error.message };
    }
  },

  getSessionDetails: async (sessionId) => {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      return { success: true, session };
    } catch (error) {
      console.error('Stripe session retrieval error:', error);
      return { success: false, error: error.message };
    }
  },

  cancelSubscription: async (subscriptionId) => {
    try {
      const subscription = await stripe.subscriptions.del(subscriptionId);
      return { success: true, subscription };
    } catch (error) {
      console.error('Stripe subscription cancellation error:', error);
      return { success: false, error: error.message };
    }
  },

  getSubscription: async (subscriptionId) => {
    try {
      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      return { success: true, subscription };
    } catch (error) {
      console.error('Stripe subscription retrieval error:', error);
      return { success: false, error: error.message };
    }
  }
};
