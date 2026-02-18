import express from 'express';
import { emailService } from '../services/emailService.js';
import { db } from '../database/db.js';

const router = express.Router();

// POST /verification/send-verification-email
router.post('/send-verification-email', async (req, res) => {
  try {
    const { brokerId, verificationId, status, rejectionReason } = req.body;

    // Validation
    if (!brokerId || !verificationId || !status) {
      return res.status(400).json({
        success: false,
        error: 'brokerId, verificationId, and status are required'
      });
    }

    if (!['verified', 'declined'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'status must be "verified" or "declined"'
      });
    }

    // If status is declined, rejectionReason is required
    if (status === 'declined' && !rejectionReason) {
      return res.status(400).json({
        success: false,
        error: 'rejectionReason is required when status is "declined"'
      });
    }

    // Get broker from database
    const broker = db.getUser(brokerId);
    if (!broker) {
      return res.status(404).json({
        success: false,
        error: 'Broker not found'
      });
    }

    // Check if broker has email
    if (!broker.email) {
      return res.status(400).json({
        success: false,
        error: 'Broker email not found'
      });
    }

    let emailResult;

    if (status === 'verified') {
      // Send approval email
      emailResult = await emailService.sendBrokerVerificationApprovalEmail(
        broker.email,
        broker.name || 'Broker',
        verificationId
      );
    } else {
      // Send rejection email
      emailResult = await emailService.sendBrokerVerificationRejectionEmail(
        broker.email,
        broker.name || 'Broker',
        verificationId,
        rejectionReason
      );
    }

    if (!emailResult.success) {
      return res.status(500).json({
        success: false,
        error: `Failed to send ${status} email: ${emailResult.error}`
      });
    }

    // Update broker verification status in database
    db.updateUser(brokerId, {
      verificationStatus: status,
      verificationId: verificationId,
      verificationUpdatedAt: new Date().toISOString(),
      ...(status === 'declined' && { rejectionReason: rejectionReason })
    });

    res.json({
      success: true,
      message: 'Email sent',
      status: status,
      brokerId: brokerId,
      verificationId: verificationId
    });
  } catch (error) {
    console.error('Send verification email error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;