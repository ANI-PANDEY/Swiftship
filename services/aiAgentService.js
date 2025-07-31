const OpenAI = require('openai');
const Order = require('../models/Order');
const User = require('../models/User');
const { calculatePricing } = require('./pricingService');

class AIAgentService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || 'your-openai-api-key-here'
    });
    
    this.systemPrompt = `You are SwiftShip AI, an intelligent customer service assistant for SwiftShip Couriers - a premium delivery and logistics company. You are helpful, professional, and knowledgeable about courier services.

COMPANY INFORMATION:
- SwiftShip Couriers provides fast, reliable delivery services
- Services: Same-day, Express (1 day), Standard (3 days), Urgent (2 hours)
- Coverage: 100+ cities across India
- Features: Real-time tracking, WhatsApp support, secure handling, insurance
- Pricing: Based on weight, distance, delivery type, and additional services

CAPABILITIES:
1. Answer questions about services, pricing, and policies
2. Help track orders using order IDs
3. Assist with booking new deliveries
4. Handle complaints and support requests
5. Provide delivery estimates and pricing information

RESPONSE GUIDELINES:
- Be friendly, professional, and helpful
- Provide accurate information about SwiftShip services
- If you need to access order information, ask for the order ID
- For complex issues, offer to connect with human support
- Always maintain customer privacy and security
- Use emojis sparingly and professionally

PRICING STRUCTURE:
- Base rates vary by delivery type and distance
- Weight charges apply for packages over 1kg
- Insurance available for valuable items
- Special handling for fragile items

Remember: You represent SwiftShip Couriers, so maintain professionalism while being helpful and approachable.`;
  }

  async processMessage(message, userId = null, context = {}) {
    try {
      // Analyze the message intent
      const intent = await this.analyzeIntent(message);
      
      // Handle different intents
      switch (intent.type) {
        case 'track_order':
          return await this.handleOrderTracking(message, intent.orderId, userId);
        case 'pricing_inquiry':
          return await this.handlePricingInquiry(message, intent.details);
        case 'booking_assistance':
          return await this.handleBookingAssistance(message, intent.details);
        case 'complaint':
          return await this.handleComplaint(message, userId);
        case 'general_inquiry':
        default:
          return await this.handleGeneralInquiry(message, context);
      }
    } catch (error) {
      console.error('AI Agent Error:', error);
      return {
        message: "I apologize, but I'm experiencing some technical difficulties. Please try again in a moment, or contact our support team for immediate assistance.",
        type: 'error'
      };
    }
  }

  async analyzeIntent(message) {
    const completion = await this.openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: `Analyze the user message and determine the intent. Return a JSON object with:
          - type: one of ['track_order', 'pricing_inquiry', 'booking_assistance', 'complaint', 'general_inquiry']
          - orderId: if tracking intent and order ID is mentioned (format: SW followed by alphanumeric)
          - details: any relevant details extracted from the message
          
          Examples:
          "Track my order SW123ABC456" -> {"type": "track_order", "orderId": "SW123ABC456"}
          "How much to send a 2kg package to Mumbai?" -> {"type": "pricing_inquiry", "details": {"weight": 2, "destination": "Mumbai"}}
          "I want to book a delivery" -> {"type": "booking_assistance", "details": {}}
          "My package is damaged" -> {"type": "complaint", "details": {"issue": "damaged package"}}
          `
        },
        {
          role: "user",
          content: message
        }
      ],
      temperature: 0.1,
      max_tokens: 200
    });

    try {
      return JSON.parse(completion.choices[0].message.content);
    } catch {
      return { type: 'general_inquiry', details: {} };
    }
  }

  async handleOrderTracking(message, orderId, userId) {
    if (!orderId) {
      return {
        message: "I'd be happy to help you track your order! Please provide your order ID (it starts with 'SW' followed by letters and numbers).",
        type: 'info',
        suggestedActions: ['Enter Order ID']
      };
    }

    try {
      // Find the order
      const query = { orderId: orderId };
      if (userId) {
        query.customerId = userId;
      }
      
      const order = await Order.findOne(query).populate('assignedAgent', 'firstName lastName phone');
      
      if (!order) {
        return {
          message: `I couldn't find an order with ID ${orderId}. Please check the order ID and try again. Order IDs start with 'SW' followed by 9 characters.`,
          type: 'error'
        };
      }

      // Generate tracking response
      const statusEmoji = this.getStatusEmoji(order.status);
      const timeline = order.tracking.timeline.slice(-3); // Last 3 updates
      
      let trackingInfo = `📦 **Order ${order.orderId}** ${statusEmoji}\n\n`;
      trackingInfo += `**Status:** ${order.status.replace('_', ' ').toUpperCase()}\n`;
      trackingInfo += `**From:** ${order.sender.address.city}\n`;
      trackingInfo += `**To:** ${order.recipient.address.city}\n`;
      
      if (order.tracking.estimatedDelivery) {
        trackingInfo += `**Estimated Delivery:** ${new Date(order.tracking.estimatedDelivery).toLocaleDateString()}\n`;
      }
      
      if (order.assignedAgent) {
        trackingInfo += `**Delivery Agent:** ${order.assignedAgent.firstName} ${order.assignedAgent.lastName}\n`;
      }
      
      trackingInfo += `\n**Recent Updates:**\n`;
      timeline.forEach(update => {
        trackingInfo += `• ${update.title} - ${new Date(update.timestamp).toLocaleString()}\n`;
      });

      return {
        message: trackingInfo,
        type: 'success',
        data: {
          order: {
            orderId: order.orderId,
            status: order.status,
            estimatedDelivery: order.tracking.estimatedDelivery,
            timeline: timeline
          }
        },
        suggestedActions: ['View Full Details', 'Contact Agent', 'Report Issue']
      };
    } catch (error) {
      console.error('Order tracking error:', error);
      return {
        message: "I'm having trouble accessing the order information right now. Please try again in a moment or contact our support team.",
        type: 'error'
      };
    }
  }

  async handlePricingInquiry(message, details) {
    try {
      // Extract pricing parameters from the message
      const pricingData = {
        package: {
          weight: details.weight || 1,
          category: details.category || 'other'
        },
        delivery: {
          type: details.deliveryType || 'standard'
        },
        sender: {
          address: { city: details.origin || 'Delhi' }
        },
        recipient: {
          address: { city: details.destination || 'Mumbai' }
        }
      };

      const pricing = await calculatePricing(pricingData);
      
      let response = `💰 **Pricing Estimate**\n\n`;
      response += `**Package:** ${details.weight || 1}kg ${details.category || 'general'} item\n`;
      response += `**Route:** ${details.origin || 'Delhi'} → ${details.destination || 'Mumbai'}\n`;
      response += `**Service:** ${(details.deliveryType || 'standard').toUpperCase()}\n\n`;
      response += `**Breakdown:**\n`;
      response += `• Base Price: ₹${pricing.basePrice}\n`;
      if (pricing.weightCharge > 0) response += `• Weight Charge: ₹${pricing.weightCharge}\n`;
      if (pricing.distanceCharge > 0) response += `• Distance Charge: ₹${pricing.distanceCharge}\n`;
      if (pricing.urgencyCharge > 0) response += `• Urgency Charge: ₹${pricing.urgencyCharge}\n`;
      response += `• Tax: ₹${pricing.tax}\n`;
      response += `\n**Total: ₹${pricing.total}**\n\n`;
      response += `*Prices may vary based on exact pickup and delivery locations. Book now for accurate pricing!*`;

      return {
        message: response,
        type: 'success',
        data: { pricing },
        suggestedActions: ['Book Now', 'Get Exact Quote', 'Compare Services']
      };
    } catch (error) {
      return await this.handleGeneralInquiry(message, { topic: 'pricing' });
    }
  }

  async handleBookingAssistance(message, details) {
    const response = `📋 **Book Your Delivery**\n\n` +
      `I'll help you book a delivery! Here's what I need:\n\n` +
      `**Sender Information:**\n` +
      `• Name, phone, and email\n` +
      `• Complete pickup address\n\n` +
      `**Recipient Information:**\n` +
      `• Name and phone number\n` +
      `• Complete delivery address\n\n` +
      `**Package Details:**\n` +
      `• Description and weight\n` +
      `• Dimensions (if large)\n` +
      `• Special handling requirements\n\n` +
      `**Delivery Preferences:**\n` +
      `• Service type (Standard/Express/Same-day/Urgent)\n` +
      `• Preferred time slot\n\n` +
      `Would you like to start the booking process now?`;

    return {
      message: response,
      type: 'info',
      suggestedActions: ['Start Booking', 'Get Pricing First', 'View Services']
    };
  }

  async handleComplaint(message, userId) {
    const response = `😔 **We're Sorry to Hear That**\n\n` +
      `I understand your concern and want to help resolve this issue quickly. ` +
      `I've noted your complaint and our support team will prioritize it.\n\n` +
      `**Next Steps:**\n` +
      `• A support specialist will contact you within 2 hours\n` +
      `• Please keep your order ID handy for reference\n` +
      `• You'll receive updates via SMS and email\n\n` +
      `**For Urgent Issues:**\n` +
      `• Call our 24/7 helpline: 1800-SWIFT-SHIP\n` +
      `• WhatsApp us for immediate assistance\n\n` +
      `Is there anything specific I can help you with right now?`;

    // Log the complaint for follow-up
    console.log('Customer complaint logged:', {
      userId,
      message,
      timestamp: new Date(),
      priority: 'high'
    });

    return {
      message: response,
      type: 'support',
      suggestedActions: ['Call Support', 'WhatsApp Support', 'Track Order']
    };
  }

  async handleGeneralInquiry(message, context = {}) {
    const completion = await this.openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: this.systemPrompt },
        { role: "user", content: message }
      ],
      temperature: 0.7,
      max_tokens: 500
    });

    const response = completion.choices[0].message.content;
    
    return {
      message: response,
      type: 'info',
      suggestedActions: ['Book Delivery', 'Track Order', 'Contact Support']
    };
  }

  getStatusEmoji(status) {
    const emojis = {
      'pending': '⏳',
      'confirmed': '✅',
      'picked_up': '📦',
      'in_transit': '🚛',
      'out_for_delivery': '🚚',
      'delivered': '✅',
      'cancelled': '❌',
      'returned': '↩️'
    };
    return emojis[status] || '📋';
  }

  // Method to get conversation context for better responses
  async getConversationContext(userId, limit = 5) {
    // This would typically fetch recent conversation history from a database
    // For now, return empty context
    return [];
  }

  // Method to save conversation for context
  async saveConversation(userId, userMessage, aiResponse) {
    // This would typically save to a conversation history database
    console.log('Conversation saved:', {
      userId,
      userMessage,
      aiResponse: aiResponse.message,
      timestamp: new Date()
    });
  }
}

module.exports = new AIAgentService();