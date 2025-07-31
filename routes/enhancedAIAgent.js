const express = require('express');
const router = express.Router();
const EnhancedAIAgentService = require('../services/enhancedAIAgentService');
const OrderService = require('../services/orderService');
const PricingService = require('../services/enhancedPricingService');
const UserService = require('../services/userService');
const PaymentService = require('../services/paymentService');
const { authenticateToken } = require('../middleware/auth');

// Initialize services
const aiAgentService = new EnhancedAIAgentService();
const orderService = new OrderService();
const pricingService = new PricingService();
const userService = new UserService();
const paymentService = new PaymentService();

// Chat endpoint with enhanced AI
router.post('/chat', async (req, res) => {
  try {
    const { message, conversationId, context = {} } = req.body;
    
    if (!message || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Message is required'
      });
    }

    // Get user ID from token if available
    let userId = null;
    if (req.headers.authorization) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userId = decoded.userId;
      } catch (error) {
        // Continue without user ID for guest users
      }
    }

    // Process message with enhanced AI
    const response = await aiAgentService.processMessage(message, userId, {
      ...context,
      conversationId,
      timestamp: new Date(),
      userAgent: req.headers['user-agent']
    });

    // Generate conversation ID if not provided
    const finalConversationId = conversationId || `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    res.json({
      success: true,
      data: {
        response: response.response,
        type: response.type || 'info',
        suggestedActions: response.suggestedActions || [],
        conversationId: finalConversationId,
        timestamp: new Date(),
        data: response.data || {}
      }
    });

  } catch (error) {
    console.error('Enhanced AI Chat error:', error);
    res.status(500).json({
      success: false,
      message: 'AI service temporarily unavailable',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Quick action endpoint
router.post('/quick-action', async (req, res) => {
  try {
    const { action, data = {}, conversationId } = req.body;
    
    if (!action) {
      return res.status(400).json({
        success: false,
        message: 'Action is required'
      });
    }

    let userId = null;
    if (req.headers.authorization) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userId = decoded.userId;
      } catch (error) {
        // Continue without user ID
      }
    }

    let response;

    switch (action) {
      case 'track_order':
        if (!data.orderId) {
          response = {
            response: "Please provide an order ID to track your package.",
            type: 'info',
            suggestedActions: ['Enter Order ID']
          };
        } else {
          response = await aiAgentService.handleOrderTracking(
            `Track order ${data.orderId}`, 
            { order_id: data.orderId }, 
            userId
          );
        }
        break;

      case 'get_pricing':
        const pricingMessage = data.weight && data.fromCity && data.toCity ?
          `Get pricing for ${data.weight}kg package from ${data.fromCity} to ${data.toCity}` :
          'I need a pricing quote';
        response = await aiAgentService.handlePricingInquiry(pricingMessage, data, userId);
        break;

      case 'book_delivery':
        response = await aiAgentService.handleBookingRequest('I want to book a delivery', data, userId);
        break;

      case 'contact_agent':
        if (!data.orderId) {
          response = {
            response: "Please provide your order ID to connect with your delivery agent.",
            type: 'info',
            suggestedActions: ['Enter Order ID']
          };
        } else {
          response = await aiAgentService.handleAgentCommunication(
            `Contact agent for order ${data.orderId}`, 
            { order_id: data.orderId }, 
            userId
          );
        }
        break;

      case 'payment_help':
        response = await aiAgentService.handlePaymentAssistance(
          data.orderId ? `Payment help for order ${data.orderId}` : 'I need payment help',
          data,
          userId
        );
        break;

      case 'account_info':
        response = await aiAgentService.handleAccountManagement('Show my account info', data, userId);
        break;

      default:
        response = {
          response: `I'm not sure how to handle the "${action}" action. Please try a different option or ask me directly.`,
          type: 'error',
          suggestedActions: ['Track Order', 'Get Pricing', 'Book Delivery', 'Contact Support']
        };
    }

    res.json({
      success: true,
      data: {
        ...response,
        conversationId: conversationId || `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date()
      }
    });

  } catch (error) {
    console.error('Quick action error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process quick action',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get comprehensive pricing
router.post('/pricing', async (req, res) => {
  try {
    const pricingParams = req.body;
    
    // Validate required parameters
    if (!pricingParams.weight || !pricingParams.fromCity || !pricingParams.toCity) {
      return res.status(400).json({
        success: false,
        message: 'Weight, fromCity, and toCity are required'
      });
    }

    const pricingResult = await pricingService.getComprehensivePricing(pricingParams);
    
    res.json({
      success: true,
      data: pricingResult
    });

  } catch (error) {
    console.error('Pricing API error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate pricing',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Create order through AI
router.post('/create-order', authenticateToken, async (req, res) => {
  try {
    const orderData = req.body;
    const userId = req.user.userId;

    const orderResult = await orderService.createOrder(orderData, userId);
    
    if (!orderResult.success) {
      return res.status(400).json({
        success: false,
        message: orderResult.message || 'Failed to create order'
      });
    }

    res.json({
      success: true,
      data: orderResult
    });

  } catch (error) {
    console.error('Create order API error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create order',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get order details
router.get('/order/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    
    let userId = null;
    if (req.headers.authorization) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userId = decoded.userId;
      } catch (error) {
        // Continue without user ID for guest tracking
      }
    }

    const orderResult = await orderService.getOrderDetails(orderId, userId);
    
    if (!orderResult.success) {
      return res.status(404).json({
        success: false,
        message: orderResult.message || 'Order not found'
      });
    }

    res.json({
      success: true,
      data: orderResult.order
    });

  } catch (error) {
    console.error('Get order API error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get order details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update order status (for agents)
router.put('/order/:orderId/status', authenticateToken, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, description, location } = req.body;
    const agentId = req.user.userId; // Assuming agent authentication

    const result = await orderService.updateOrderStatus(orderId, status, description, location);
    
    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.message || 'Failed to update order status'
      });
    }

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Update order status API error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Cancel order
router.post('/order/:orderId/cancel', authenticateToken, async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason } = req.body;
    const userId = req.user.userId;

    const result = await orderService.cancelOrder(orderId, userId, reason);
    
    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.message || 'Failed to cancel order'
      });
    }

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Cancel order API error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel order',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get user orders
router.get('/user/orders', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10, status } = req.query;

    const result = await orderService.getUserOrders(userId, parseInt(page), parseInt(limit), status);
    
    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Get user orders API error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user orders',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Create payment order
router.post('/payment/create', authenticateToken, async (req, res) => {
  try {
    const { orderId, amount } = req.body;
    const userId = req.user.userId;

    const result = await paymentService.createPaymentOrder({
      orderId,
      amount,
      userId
    });
    
    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.message || 'Failed to create payment order'
      });
    }

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Create payment API error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment order',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Verify payment
router.post('/payment/verify', authenticateToken, async (req, res) => {
  try {
    const paymentData = req.body;

    const result = await paymentService.verifyPayment(paymentData);
    
    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.message || 'Payment verification failed'
      });
    }

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Verify payment API error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment verification failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get conversation history (if implemented)
router.get('/conversations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 20 } = req.query;

    // This would get conversation history from database
    // For now, return empty array
    res.json({
      success: true,
      data: {
        conversations: [],
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: 0,
          pages: 0
        }
      }
    });

  } catch (error) {
    console.error('Get conversations API error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get conversation history',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Enhanced AI Agent service is running',
    timestamp: new Date(),
    services: {
      ai: !!process.env.OPENAI_API_KEY,
      database: true, // Would check actual DB connection
      payment: !!process.env.RAZORPAY_KEY_ID,
      notifications: true
    }
  });
});

// Get service capabilities
router.get('/capabilities', (req, res) => {
  res.json({
    success: true,
    data: {
      features: [
        'Real-time order tracking',
        'Dynamic pricing calculations',
        'Complete booking process',
        'Payment processing',
        'Agent communication',
        'Account management',
        'Multi-language support',
        'Smart recommendations'
      ],
      intents: [
        'order_tracking',
        'pricing_inquiry', 
        'booking_request',
        'payment_assistance',
        'agent_communication',
        'account_management',
        'complaint_support',
        'service_inquiry'
      ],
      channels: [
        'web_chat',
        'mobile_app',
        'whatsapp',
        'sms',
        'email'
      ]
    }
  });
});

module.exports = router;