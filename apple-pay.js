import express from 'express';
import { applePayService } from '../services/applePayService.js';
import { db } from '../database/db.js';
import { emailService } from '../services/emailService.js';
import { smsService } from '../services/smsService.js';

const router = express.Router();

// POST /apple-pay/validate-session
// Validate Apple Pay payment session
router.post('/validate-session', async (req, res) => {
  try {
    const { amount, productName, currency } = req.body;

    // Validate required fields
    if (!amount || !productName) {
      return res.status(400).json({
        success: false,
        error: 'amount and productName are required'
      });
    }

    // Validate Apple Pay session
    const result = await applePayService.validateSession(
      amount,
      productName,
      currency || 'USD'
    );

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (error) {
    console.error('Validate session error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /apple-pay/process-payment
// Process Apple Pay payment
router.post('/process-payment', async (req, res) => {
  try {
    const { paymentToken, amount, productName, userId, paymentType } = req.body;

    // Validate required fields
    if (!paymentToken || !amount || !productName) {
      return res.status(400).json({
        success: false,
        error: 'paymentToken, amount, and productName are required'
      });
    }

    // Process payment
    const result = await applePayService.processPayment(
      paymentToken,
      amount,
      productName,
      userId,
      paymentType || 'one-time'
    );

    if (!result.success) {
      return res.status(400).json(result);
    }

    // If subscription payment and userId provided, update user subscription status
    if (result.success && paymentType === 'subscription' && userId) {
      try {
        const user = db.getUser(userId);
        if (user) {
          // Calculate subscription end date (1 month for subscription)
          const endDate = new Date();
          endDate.setMonth(endDate.getMonth() + 1);

          // Update user subscription
          db.updateUser(userId, {
            subscriptionStatus: 'active',
            subscriptionId: result.transactionId,
            subscriptionType: productName,
            subscriptionEndDate: endDate.toISOString(),
            lastPaymentDate: new Date().toISOString(),
            paymentMethod: 'apple_pay'
          });

          // Send payment confirmation email
          if (user.email) {
            await emailService.sendPaymentConfirmation(
              user.email,
              productName,
              amount,
              endDate.toISOString()
            );
          }

          // Send payment confirmation SMS
          if (user.phone) {
            await smsService.sendPaymentConfirmationSMS(
              user.phone,
              productName,
              amount
            );
          }
        }
      } catch (updateError) {
        console.error('Error updating user subscription:', updateError);
        // Don't fail the payment response, just log the error
      }
    }

    res.json(result);
  } catch (error) {
    console.error('Process payment error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: 'Payment processing failed. Please try again.'
    });
  }
});

// GET /apple-pay/receipt/:transactionId
// Retrieve payment receipt
router.get('/receipt/:transactionId', async (req, res) => {
  try {
    const { transactionId } = req.params;

    if (!transactionId) {
      return res.status(400).json({
        success: false,
        error: 'transactionId is required'
      });
    }

    // Get receipt
    const result = await applePayService.getReceipt(transactionId);

    if (!result.success) {
      return res.status(404).json(result);
    }

    res.json(result.receipt);
  } catch (error) {
    console.error('Get receipt error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /apple-pay/session/:sessionId
// Get session details (internal use)
router.get('/session/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: 'sessionId is required'
      });
    }

    // Get session
    const result = await applePayService.getSession(sessionId);

    if (!result.success) {
      return res.status(404).json(result);
    }

    res.json(result.session);
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET /apple-pay/health
// Health check endpoint
router.get('/health', async (req, res) => {
  try {
    const result = applePayService.healthCheck();
    res.json(result);
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

export default router;
