const express = require('express');
const { body, validationResult } = require('express-validator');
const aiAgentService = require('../services/aiAgentService');
const router = express.Router();

// Chat with AI Agent
router.post('/chat', [
  body('message').notEmpty().withMessage('Message is required'),
  body('conversationId').optional().isString(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { message, conversationId, context = {} } = req.body;
    const userId = req.user?.userId || null;

    // Process the message with AI Agent
    const response = await aiAgentService.processMessage(message, userId, context);

    // Save conversation for context (if user is logged in)
    if (userId) {
      await aiAgentService.saveConversation(userId, message, response);
    }

    res.json({
      success: true,
      data: {
        response: response.message,
        type: response.type,
        suggestedActions: response.suggestedActions || [],
        data: response.data || null,
        conversationId: conversationId || `conv_${Date.now()}`
      }
    });

  } catch (error) {
    console.error('AI Chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process message',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get conversation history (for logged-in users)
router.get('/conversations', async (req, res) => {
  try {
    if (!req.user?.userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const conversations = await aiAgentService.getConversationContext(req.user.userId, 20);

    res.json({
      success: true,
      data: { conversations }
    });

  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get conversations',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Quick actions endpoint
router.post('/quick-action', [
  body('action').isIn(['track_order', 'get_pricing', 'book_delivery', 'contact_support']).withMessage('Invalid action'),
  body('data').optional().isObject(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { action, data = {} } = req.body;
    const userId = req.user?.userId || null;

    let message = '';
    switch (action) {
      case 'track_order':
        message = data.orderId ? `Track my order ${data.orderId}` : 'I want to track my order';
        break;
      case 'get_pricing':
        message = `What's the price to send a ${data.weight || 1}kg package from ${data.from || 'Delhi'} to ${data.to || 'Mumbai'}?`;
        break;
      case 'book_delivery':
        message = 'I want to book a delivery';
        break;
      case 'contact_support':
        message = 'I need help with my order';
        break;
    }

    const response = await aiAgentService.processMessage(message, userId, data);

    res.json({
      success: true,
      data: {
        response: response.message,
        type: response.type,
        suggestedActions: response.suggestedActions || [],
        data: response.data || null
      }
    });

  } catch (error) {
    console.error('Quick action error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process quick action',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

module.exports = router;