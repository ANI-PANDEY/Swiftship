const Razorpay = require('razorpay');
const crypto = require('crypto');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const User = require('../models/User');
const NotificationService = require('./enhancedNotificationService');

class PaymentService {
  constructor() {
    // Initialize Razorpay
    this.razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });

    this.notificationService = new NotificationService();

    // Payment configuration
    this.config = {
      currency: 'INR',
      receipt_prefix: 'SW_',
      webhook_secret: process.env.RAZORPAY_WEBHOOK_SECRET,
      refund_processing_time: '3-5 business days'
    };

    // Payment methods
    this.paymentMethods = {
      'card': 'Credit/Debit Card',
      'netbanking': 'Net Banking',
      'wallet': 'Digital Wallet',
      'upi': 'UPI',
      'cod': 'Cash on Delivery'
    };
  }

  // Create payment order
  async createPaymentOrder(orderData) {
    try {
      const { orderId, amount, currency = 'INR', userId } = orderData;

      // Validate order
      const order = await Order.findOne({ orderId });
      if (!order) {
        throw new Error('Order not found');
      }

      if (order.paymentStatus === 'paid') {
        throw new Error('Order already paid');
      }

      // Create Razorpay order
      const razorpayOrder = await this.razorpay.orders.create({
        amount: Math.round(amount * 100), // Convert to paise
        currency,
        receipt: `${this.config.receipt_prefix}${orderId}`,
        notes: {
          orderId,
          userId: userId.toString()
        }
      });

      // Save payment record
      const payment = new Payment({
        orderId,
        userId,
        razorpayOrderId: razorpayOrder.id,
        amount,
        currency,
        status: 'created',
        method: null,
        createdAt: new Date()
      });

      await payment.save();

      // Update order payment status
      order.paymentOrderId = razorpayOrder.id;
      order.paymentStatus = 'pending';
      await order.save();

      return {
        success: true,
        paymentOrder: {
          id: razorpayOrder.id,
          amount: razorpayOrder.amount,
          currency: razorpayOrder.currency,
          orderId: orderId
        },
        razorpayKeyId: process.env.RAZORPAY_KEY_ID
      };

    } catch (error) {
      console.error('Create payment order error:', error);
      throw new Error(`Failed to create payment order: ${error.message}`);
    }
  }

  // Verify payment signature
  async verifyPayment(paymentData) {
    try {
      const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        orderId
      } = paymentData;

      // Verify signature
      const body = razorpay_order_id + "|" + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body.toString())
        .digest('hex');

      if (expectedSignature !== razorpay_signature) {
        throw new Error('Invalid payment signature');
      }

      // Get payment details from Razorpay
      const paymentDetails = await this.razorpay.payments.fetch(razorpay_payment_id);

      // Update payment record
      const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
      if (!payment) {
        throw new Error('Payment record not found');
      }

      payment.razorpayPaymentId = razorpay_payment_id;
      payment.status = 'captured';
      payment.method = paymentDetails.method;
      payment.bank = paymentDetails.bank;
      payment.wallet = paymentDetails.wallet;
      payment.vpa = paymentDetails.vpa;
      payment.paidAt = new Date();
      payment.paymentDetails = paymentDetails;

      await payment.save();

      // Update order
      const order = await Order.findOne({ orderId });
      order.paymentStatus = 'paid';
      order.paymentId = razorpay_payment_id;
      order.paidAt = new Date();
      order.statusHistory.push({
        status: 'payment_confirmed',
        timestamp: new Date(),
        description: 'Payment confirmed successfully'
      });

      await order.save();

      // Send payment confirmation
      await this.sendPaymentConfirmation(order, payment);

      return {
        success: true,
        message: 'Payment verified successfully',
        payment: {
          id: payment._id,
          orderId,
          amount: payment.amount,
          method: payment.method,
          status: payment.status,
          paidAt: payment.paidAt
        }
      };

    } catch (error) {
      console.error('Payment verification error:', error);
      
      // Update payment as failed
      if (paymentData.razorpay_order_id) {
        await Payment.findOneAndUpdate(
          { razorpayOrderId: paymentData.razorpay_order_id },
          { 
            status: 'failed',
            failureReason: error.message,
            failedAt: new Date()
          }
        );
      }

      throw new Error(`Payment verification failed: ${error.message}`);
    }
  }

  // Handle payment failure
  async handlePaymentFailure(paymentData) {
    try {
      const { razorpay_order_id, error } = paymentData;

      // Update payment record
      const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
      if (payment) {
        payment.status = 'failed';
        payment.failureReason = error.description;
        payment.errorCode = error.code;
        payment.failedAt = new Date();
        await payment.save();

        // Update order
        const order = await Order.findOne({ orderId: payment.orderId });
        if (order) {
          order.paymentStatus = 'failed';
          order.statusHistory.push({
            status: 'payment_failed',
            timestamp: new Date(),
            description: `Payment failed: ${error.description}`
          });
          await order.save();

          // Send failure notification
          await this.sendPaymentFailureNotification(order, error);
        }
      }

      return {
        success: true,
        message: 'Payment failure recorded'
      };

    } catch (error) {
      console.error('Handle payment failure error:', error);
      throw new Error('Failed to handle payment failure');
    }
  }

  // Process refund
  async processRefund(orderId, amount = null, reason = 'Customer request') {
    try {
      const order = await Order.findOne({ orderId });
      if (!order) {
        throw new Error('Order not found');
      }

      if (order.paymentStatus !== 'paid') {
        throw new Error('Order payment not found or not paid');
      }

      const payment = await Payment.findOne({ orderId });
      if (!payment) {
        throw new Error('Payment record not found');
      }

      // Calculate refund amount
      const refundAmount = amount || payment.amount;
      if (refundAmount > payment.amount) {
        throw new Error('Refund amount cannot exceed paid amount');
      }

      // Create refund with Razorpay
      const refund = await this.razorpay.payments.refund(payment.razorpayPaymentId, {
        amount: Math.round(refundAmount * 100), // Convert to paise
        notes: {
          orderId,
          reason
        }
      });

      // Update payment record
      payment.refunds.push({
        razorpayRefundId: refund.id,
        amount: refundAmount,
        reason,
        status: 'processed',
        processedAt: new Date()
      });

      payment.refundedAmount = (payment.refundedAmount || 0) + refundAmount;
      
      if (payment.refundedAmount >= payment.amount) {
        payment.status = 'refunded';
        order.paymentStatus = 'refunded';
      } else {
        payment.status = 'partially_refunded';
        order.paymentStatus = 'partially_refunded';
      }

      await payment.save();

      // Update order
      order.statusHistory.push({
        status: 'refund_processed',
        timestamp: new Date(),
        description: `Refund of ₹${refundAmount} processed. Reason: ${reason}`
      });

      await order.save();

      // Send refund confirmation
      await this.sendRefundConfirmation(order, refundAmount, reason);

      return {
        success: true,
        refund: {
          id: refund.id,
          orderId,
          amount: refundAmount,
          status: 'processed',
          estimatedSettlement: this.config.refund_processing_time
        },
        message: 'Refund processed successfully'
      };

    } catch (error) {
      console.error('Process refund error:', error);
      throw new Error(`Failed to process refund: ${error.message}`);
    }
  }

  // Get payment history
  async getPaymentHistory(userId, page = 1, limit = 10) {
    try {
      const payments = await Payment.find({ userId })
        .populate('orderId', 'orderId senderDetails recipientDetails serviceType')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .lean();

      const total = await Payment.countDocuments({ userId });

      return {
        success: true,
        payments: payments.map(payment => ({
          id: payment._id,
          orderId: payment.orderId,
          amount: payment.amount,
          method: payment.method,
          status: payment.status,
          paidAt: payment.paidAt,
          refundedAmount: payment.refundedAmount || 0
        })),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };

    } catch (error) {
      console.error('Get payment history error:', error);
      throw new Error('Failed to get payment history');
    }
  }

  // Get payment analytics
  async getPaymentAnalytics(timeframe = '30d') {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(timeframe));

      const analytics = await Payment.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: null,
            totalTransactions: { $sum: 1 },
            totalAmount: { $sum: '$amount' },
            successfulPayments: {
              $sum: { $cond: [{ $eq: ['$status', 'captured'] }, 1, 0] }
            },
            failedPayments: {
              $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] }
            },
            totalRefunds: { $sum: '$refundedAmount' },
            avgTransactionAmount: { $avg: '$amount' }
          }
        }
      ]);

      const methodAnalytics = await Payment.aggregate([
        { $match: { createdAt: { $gte: startDate }, status: 'captured' } },
        {
          $group: {
            _id: '$method',
            count: { $sum: 1 },
            amount: { $sum: '$amount' }
          }
        }
      ]);

      const stats = analytics[0] || {
        totalTransactions: 0,
        totalAmount: 0,
        successfulPayments: 0,
        failedPayments: 0,
        totalRefunds: 0,
        avgTransactionAmount: 0
      };

      // Calculate success rate
      stats.successRate = stats.totalTransactions > 0 ? 
        (stats.successfulPayments / stats.totalTransactions) * 100 : 0;

      return {
        success: true,
        analytics: {
          overview: stats,
          methodBreakdown: methodAnalytics,
          timeframe
        }
      };

    } catch (error) {
      console.error('Payment analytics error:', error);
      throw new Error('Failed to get payment analytics');
    }
  }

  // Handle webhook
  async handleWebhook(body, signature) {
    try {
      // Verify webhook signature
      const expectedSignature = crypto
        .createHmac('sha256', this.config.webhook_secret)
        .update(JSON.stringify(body))
        .digest('hex');

      if (expectedSignature !== signature) {
        throw new Error('Invalid webhook signature');
      }

      const { event, payload } = body;

      switch (event) {
        case 'payment.captured':
          await this.handlePaymentCaptured(payload.payment.entity);
          break;
        case 'payment.failed':
          await this.handlePaymentFailed(payload.payment.entity);
          break;
        case 'refund.processed':
          await this.handleRefundProcessed(payload.refund.entity);
          break;
        default:
          console.log(`Unhandled webhook event: ${event}`);
      }

      return { success: true };

    } catch (error) {
      console.error('Webhook handling error:', error);
      throw new Error('Failed to handle webhook');
    }
  }

  // Utility methods
  async sendPaymentConfirmation(order, payment) {
    try {
      const user = await User.findById(order.userId);
      if (!user) return;

      await this.notificationService.sendSMS(
        order.senderDetails.phone,
        `SwiftShip: Payment of ₹${payment.amount} confirmed for order ${order.orderId}. Your package will be picked up soon!`
      );

      await this.notificationService.sendEmail(
        user.email,
        `Payment Confirmed - SwiftShip ${order.orderId}`,
        'payment-confirmation',
        {
          customerName: user.name,
          orderId: order.orderId,
          amount: payment.amount,
          method: this.paymentMethods[payment.method] || payment.method,
          paidAt: payment.paidAt.toLocaleString('en-IN')
        }
      );

    } catch (error) {
      console.error('Send payment confirmation error:', error);
    }
  }

  async sendPaymentFailureNotification(order, error) {
    try {
      const user = await User.findById(order.userId);
      if (!user) return;

      await this.notificationService.sendSMS(
        order.senderDetails.phone,
        `SwiftShip: Payment failed for order ${order.orderId}. Please try again or contact support.`
      );

    } catch (error) {
      console.error('Send payment failure notification error:', error);
    }
  }

  async sendRefundConfirmation(order, amount, reason) {
    try {
      const user = await User.findById(order.userId);
      if (!user) return;

      await this.notificationService.sendSMS(
        order.senderDetails.phone,
        `SwiftShip: Refund of ₹${amount} processed for order ${order.orderId}. Amount will be credited within ${this.config.refund_processing_time}.`
      );

      await this.notificationService.sendEmail(
        user.email,
        `Refund Processed - SwiftShip ${order.orderId}`,
        'refund-confirmation',
        {
          customerName: user.name,
          orderId: order.orderId,
          amount,
          reason,
          processingTime: this.config.refund_processing_time
        }
      );

    } catch (error) {
      console.error('Send refund confirmation error:', error);
    }
  }

  async handlePaymentCaptured(paymentEntity) {
    // Handle successful payment capture
    console.log('Payment captured:', paymentEntity.id);
  }

  async handlePaymentFailed(paymentEntity) {
    // Handle payment failure
    console.log('Payment failed:', paymentEntity.id);
  }

  async handleRefundProcessed(refundEntity) {
    // Handle refund processing
    console.log('Refund processed:', refundEntity.id);
  }

  // COD (Cash on Delivery) methods
  async createCODOrder(orderData) {
    try {
      const { orderId, amount } = orderData;

      const order = await Order.findOne({ orderId });
      if (!order) {
        throw new Error('Order not found');
      }

      // Create COD payment record
      const payment = new Payment({
        orderId,
        userId: order.userId,
        amount,
        currency: 'INR',
        method: 'cod',
        status: 'pending',
        createdAt: new Date()
      });

      await payment.save();

      // Update order
      order.paymentStatus = 'cod_pending';
      order.paymentMethod = 'cod';
      await order.save();

      return {
        success: true,
        message: 'COD order created successfully',
        payment: {
          id: payment._id,
          method: 'cod',
          amount,
          status: 'pending'
        }
      };

    } catch (error) {
      console.error('Create COD order error:', error);
      throw new Error(`Failed to create COD order: ${error.message}`);
    }
  }

  async confirmCODPayment(orderId, collectedAmount, agentId) {
    try {
      const payment = await Payment.findOne({ orderId, method: 'cod' });
      if (!payment) {
        throw new Error('COD payment record not found');
      }

      payment.status = 'captured';
      payment.collectedAmount = collectedAmount;
      payment.collectedBy = agentId;
      payment.paidAt = new Date();

      await payment.save();

      // Update order
      const order = await Order.findOne({ orderId });
      order.paymentStatus = 'paid';
      order.paidAt = new Date();

      await order.save();

      return {
        success: true,
        message: 'COD payment confirmed'
      };

    } catch (error) {
      console.error('Confirm COD payment error:', error);
      throw new Error('Failed to confirm COD payment');
    }
  }
}

module.exports = PaymentService;