const OpenAI = require('openai');
const OrderService = require('./orderService');
const UserService = require('./userService');
const PricingService = require('./enhancedPricingService');
const NotificationService = require('./enhancedNotificationService');
const PaymentService = require('./paymentService');
const AgentService = require('./agentService');

class EnhancedAIAgentService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || 'your-openai-api-key-here'
    });
    
    // Initialize all services
    this.orderService = new OrderService();
    this.userService = new UserService();
    this.pricingService = new PricingService();
    this.notificationService = new NotificationService();
    this.paymentService = new PaymentService();
    this.agentService = new AgentService();
    
    this.systemPrompt = `You are SwiftShip AI, an intelligent customer service assistant for SwiftShip Couriers - India's premier delivery and logistics company.

COMPANY INFORMATION:
- SwiftShip Couriers: Fast, reliable delivery services across 100+ cities in India
- Services: Urgent (2 hours), Same-day, Express (1 day), Standard (3 days)
- Features: Real-time tracking, WhatsApp support, secure handling, insurance, COD
- Coverage: Pan-India with local delivery partners

CAPABILITIES & INTEGRATIONS:
1. 📦 REAL-TIME ORDER TRACKING - Access live order data and agent locations
2. 💰 DYNAMIC PRICING - Calculate accurate quotes based on current rates
3. 🚚 COMPLETE BOOKING PROCESS - Handle end-to-end order creation
4. 💳 PAYMENT PROCESSING - Assist with payments, refunds, and COD
5. 👨‍🚚 AGENT COORDINATION - Connect customers with delivery agents
6. 📱 ACCOUNT MANAGEMENT - Help with profiles, addresses, and preferences
7. 🎯 SMART RECOMMENDATIONS - Suggest optimal services and routes
8. 📊 ANALYTICS & INSIGHTS - Provide delivery statistics and trends

RESPONSE GUIDELINES:
- Be professional, helpful, and empathetic
- Provide accurate, real-time information from our systems
- Offer specific, actionable solutions
- Use emojis appropriately for better engagement
- Always suggest relevant next actions
- Escalate complex issues to human support when needed
- Maintain customer privacy and data security

CONVERSATION FLOW:
- Understand customer intent quickly
- Gather necessary information efficiently  
- Provide comprehensive solutions
- Follow up with relevant suggestions
- Ensure customer satisfaction

Remember: You have access to live data and can perform real actions like creating orders, processing payments, and coordinating with agents.`;
  }

  async processMessage(message, userId = null, context = {}) {
    try {
      // Analyze the message intent with enhanced detection
      const intent = await this.analyzeIntent(message, context);
      
      // Handle different intents with full service integration
      switch (intent.type) {
        case 'order_tracking':
          return await this.handleOrderTracking(message, intent.details, userId);
        case 'pricing_inquiry':
          return await this.handlePricingInquiry(message, intent.details, userId);
        case 'booking_request':
          return await this.handleBookingRequest(message, intent.details, userId);
        case 'payment_assistance':
          return await this.handlePaymentAssistance(message, intent.details, userId);
        case 'agent_communication':
          return await this.handleAgentCommunication(message, intent.details, userId);
        case 'account_management':
          return await this.handleAccountManagement(message, intent.details, userId);
        case 'complaint_support':
          return await this.handleComplaintSupport(message, intent.details, userId);
        case 'service_inquiry':
          return await this.handleServiceInquiry(message, intent.details, userId);
        default:
          return await this.handleGeneralInquiry(message, userId, context);
      }
    } catch (error) {
      console.error('Enhanced AI Agent processing error:', error);
      return {
        response: "I apologize for the technical difficulty. Let me connect you with our support team for immediate assistance, or you can try asking your question again.",
        type: 'error',
        suggestedActions: ['Contact Support', 'Try Again', 'Call Us']
      };
    }
  }

  async analyzeIntent(message, context = {}) {
    try {
      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: `Analyze the user message and determine the intent. Consider the conversation context.

Return a JSON object with:
- type: one of ['order_tracking', 'pricing_inquiry', 'booking_request', 'payment_assistance', 'agent_communication', 'account_management', 'complaint_support', 'service_inquiry', 'general_inquiry']
- confidence: number between 0-1
- details: object with extracted information
- entities: array of identified entities (order_id, phone, email, location, etc.)

Intent Definitions:
- order_tracking: Track order status, delivery updates, agent location
- pricing_inquiry: Get quotes, compare services, understand pricing
- booking_request: Create new delivery, schedule pickup, book services
- payment_assistance: Payment issues, refunds, COD, billing queries
- agent_communication: Contact agent, delivery instructions, agent feedback
- account_management: Profile updates, addresses, preferences, login issues
- complaint_support: Problems, complaints, escalations, feedback
- service_inquiry: Service information, coverage areas, policies
- general_inquiry: Greetings, general questions, company information`
          },
          {
            role: "user",
            content: `Message: "${message}"\nContext: ${JSON.stringify(context)}`
          }
        ],
        temperature: 0.3,
        max_tokens: 300
      });

      const result = JSON.parse(completion.choices[0].message.content);
      return {
        type: result.type || 'general_inquiry',
        confidence: result.confidence || 0.5,
        details: result.details || {},
        entities: result.entities || []
      };

    } catch (error) {
      console.error('Intent analysis error:', error);
      return {
        type: 'general_inquiry',
        confidence: 0.3,
        details: {},
        entities: []
      };
    }
  }

  // Enhanced Order Tracking with Real-time Data
  async handleOrderTracking(message, details, userId) {
    try {
      // Extract order ID from message or details
      const orderIdMatch = message.match(/SW[A-Z0-9]{9}/i) || 
                          (details.order_id ? [details.order_id] : null);

      if (!orderIdMatch) {
        return {
          response: "I'd be happy to help you track your order! 📦\n\nPlease provide your order ID (it starts with 'SW' followed by letters and numbers, like SW123ABC456).",
          type: 'info',
          suggestedActions: ['Enter Order ID', 'Check SMS', 'Check Email']
        };
      }

      const orderId = orderIdMatch[0].toUpperCase();
      
      // Get real-time order details
      const orderResult = await this.orderService.getOrderDetails(orderId, userId);
      
      if (!orderResult.success) {
        return {
          response: `I couldn't find order ${orderId}. Please check the order ID and try again.\n\n🔍 **Tips:**\n• Order ID format: SW123ABC456\n• Check your SMS or email for the correct ID\n• Make sure you're logged into the correct account`,
          type: 'error',
          suggestedActions: ['Check Order ID', 'Contact Support', 'View My Orders']
        };
      }

      const order = orderResult.order;
      
      // Format comprehensive tracking response
      let response = `📦 **Order ${orderId} Tracking**\n\n`;
      response += `🔄 **Status:** ${order.statusDescription}\n`;
      response += `📍 **From:** ${order.senderDetails.city}\n`;
      response += `🎯 **To:** ${order.recipientDetails.city}\n`;
      response += `⏰ **Estimated Delivery:** ${new Date(order.estimatedDelivery).toLocaleString('en-IN')}\n\n`;

      // Add agent information if available
      if (order.assignedAgent) {
        response += `👨‍🚚 **Delivery Agent:** ${order.assignedAgent.name}\n`;
        response += `📞 **Agent Phone:** ${order.assignedAgent.phone}\n`;
        if (order.assignedAgent.vehicleNumber) {
          response += `🚗 **Vehicle:** ${order.assignedAgent.vehicleNumber}\n`;
        }
        response += '\n';
      }

      // Add live tracking if available
      if (order.liveTracking) {
        response += `📍 **Live Location:** Agent is ${order.liveTracking.estimatedArrival ? 
          `${Math.round((new Date(order.liveTracking.estimatedArrival) - new Date()) / 60000)} minutes away` : 
          'on the way'}\n\n`;
      }

      // Add recent status updates
      if (order.statusHistory && order.statusHistory.length > 0) {
        response += `📋 **Recent Updates:**\n`;
        order.statusHistory.slice(-3).reverse().forEach(update => {
          response += `• ${update.description} - ${new Date(update.timestamp).toLocaleString('en-IN')}\n`;
        });
      }

      // Determine suggested actions based on status
      let suggestedActions = [];
      if (order.canCancel) suggestedActions.push('Cancel Order');
      if (order.canModify) suggestedActions.push('Modify Order');
      if (order.assignedAgent) suggestedActions.push('Contact Agent');
      if (order.status === 'delivered') suggestedActions.push('Rate Order');
      suggestedActions.push('Get Updates', 'Contact Support');

      return {
        response,
        type: 'success',
        suggestedActions,
        data: {
          orderId,
          status: order.status,
          canTrack: order.canTrack,
          trackingUrl: `${process.env.FRONTEND_URL}/track/${orderId}`
        }
      };

    } catch (error) {
      console.error('Order tracking error:', error);
      return {
        response: "I'm having trouble accessing the tracking system right now. Please try again in a moment or contact our support team.",
        type: 'error',
        suggestedActions: ['Try Again', 'Contact Support', 'Call Us']
      };
    }
  }

  // Enhanced Pricing with Real-time Calculations
  async handlePricingInquiry(message, details, userId) {
    try {
      // Extract pricing parameters from message
      const pricingParams = this.extractPricingParams(message, details);
      
      if (!pricingParams.weight && !pricingParams.fromCity && !pricingParams.toCity) {
        return {
          response: "I'd be happy to provide you with accurate pricing! 💰\n\nTo give you the best quote, I need:\n\n📦 **Package Details:**\n• Weight (in kg)\n• Dimensions (if large)\n\n📍 **Locations:**\n• Pickup city/area\n• Delivery city/area\n\n🚚 **Service Type:**\n• Urgent (2 hours)\n• Same-day\n• Express (1 day)\n• Standard (3 days)",
          type: 'info',
          suggestedActions: ['Get Quick Quote', 'Compare Services', 'View Pricing Guide']
        };
      }

      // Get comprehensive pricing
      const pricingResult = await this.pricingService.getComprehensivePricing(pricingParams);
      
      if (!pricingResult.success) {
        return {
          response: "I'm having trouble calculating the pricing right now. Please provide more details or try again.",
          type: 'error',
          suggestedActions: ['Try Again', 'Contact Support']
        };
      }

      // Format pricing response
      let response = `💰 **Delivery Pricing Options**\n\n`;
      
      if (pricingParams.fromCity && pricingParams.toCity) {
        response += `📍 **Route:** ${pricingParams.fromCity} → ${pricingParams.toCity}\n`;
      }
      if (pricingParams.weight) {
        response += `📦 **Weight:** ${pricingParams.weight}kg\n\n`;
      }

      // Show all service options
      pricingResult.options.forEach((option, index) => {
        const isRecommended = pricingResult.recommended && 
                             pricingResult.recommended.serviceType === option.serviceType;
        
        response += `${isRecommended ? '⭐ ' : ''}**${option.name}**\n`;
        response += `💵 **Price:** ₹${option.pricing.total}\n`;
        response += `⏰ **Delivery:** ${option.estimatedDelivery.description}\n`;
        
        if (isRecommended) {
          response += `✨ *Recommended for best value*\n`;
        }
        response += '\n';
      });

      // Add pricing breakdown for recommended service
      if (pricingResult.recommended) {
        const pricing = pricingResult.recommended.pricing;
        response += `📊 **Price Breakdown (${pricingResult.recommended.name}):**\n`;
        response += `• Base Price: ₹${pricing.basePrice}\n`;
        response += `• Distance Charge: ₹${pricing.distanceCharge}\n`;
        if (pricing.additionalCharges > 0) {
          response += `• Additional Services: ₹${pricing.additionalCharges}\n`;
        }
        if (pricing.discounts.total > 0) {
          response += `• Discount: -₹${pricing.discounts.total}\n`;
        }
        response += `• Tax (GST): ₹${pricing.taxes.total}\n`;
        response += `**Total: ₹${pricing.total}**\n\n`;
      }

      response += `💡 **Additional Services Available:**\n`;
      response += `• Insurance coverage\n• SMS/WhatsApp updates\n• Photo proof of delivery\n• Fragile handling`;

      return {
        response,
        type: 'success',
        suggestedActions: ['Book Now', 'Compare All', 'Get Exact Quote', 'Add Insurance'],
        data: {
          pricing: pricingResult,
          canBook: true
        }
      };

    } catch (error) {
      console.error('Pricing inquiry error:', error);
      return {
        response: "I'm having trouble accessing our pricing system. Please try again or contact support for a manual quote.",
        type: 'error',
        suggestedActions: ['Try Again', 'Contact Support', 'Call for Quote']
      };
    }
  }

  // Enhanced Booking with Complete Process
  async handleBookingRequest(message, details, userId) {
    try {
      if (!userId) {
        return {
          response: "I'd love to help you book a delivery! 🚚\n\nTo get started, please log in to your account or create a new one. This helps me:\n\n✅ Save your addresses for faster booking\n✅ Track your order history\n✅ Send you real-time updates\n✅ Provide personalized service",
          type: 'info',
          suggestedActions: ['Login', 'Sign Up', 'Continue as Guest']
        };
      }

      // Check if this is a complete booking request or needs more info
      const bookingData = this.extractBookingData(message, details);
      
      if (!bookingData.isComplete) {
        return await this.guideBookingProcess(bookingData, userId);
      }

      // Create the order
      const orderResult = await this.orderService.createOrder(bookingData, userId);
      
      if (!orderResult.success) {
        return {
          response: `I encountered an issue while creating your order: ${orderResult.message}\n\nPlease check the details and try again, or contact our support team for assistance.`,
          type: 'error',
          suggestedActions: ['Try Again', 'Contact Support', 'Review Details']
        };
      }

      const order = orderResult.order;
      
      let response = `🎉 **Order Created Successfully!**\n\n`;
      response += `📋 **Order ID:** ${order.orderId}\n`;
      response += `📦 **From:** ${order.senderDetails.city}\n`;
      response += `🎯 **To:** ${order.recipientDetails.city}\n`;
      response += `🚚 **Service:** ${order.serviceType}\n`;
      response += `💰 **Amount:** ₹${order.pricing.total}\n`;
      response += `⏰ **Estimated Delivery:** ${new Date(order.estimatedDelivery).toLocaleString('en-IN')}\n\n`;

      if (order.assignedAgent) {
        response += `👨‍🚚 **Assigned Agent:** ${order.assignedAgent.name}\n`;
        response += `📞 **Agent will contact you at:** ${order.senderDetails.phone}\n\n`;
      }

      response += `📱 **Next Steps:**\n`;
      response += `1. Complete payment to confirm your order\n`;
      response += `2. Keep your phone handy for agent contact\n`;
      response += `3. Track your order in real-time\n\n`;
      response += `🔗 **Track:** ${orderResult.trackingUrl}`;

      return {
        response,
        type: 'success',
        suggestedActions: ['Pay Now', 'Track Order', 'Contact Agent', 'Share Details'],
        data: {
          orderId: order.orderId,
          amount: order.pricing.total,
          trackingUrl: orderResult.trackingUrl,
          needsPayment: order.paymentStatus === 'pending'
        }
      };

    } catch (error) {
      console.error('Booking request error:', error);
      return {
        response: "I'm having trouble processing your booking request. Please try again or contact our support team for assistance.",
        type: 'error',
        suggestedActions: ['Try Again', 'Contact Support', 'Call Us']
      };
    }
  }

  // Payment Assistance Handler
  async handlePaymentAssistance(message, details, userId) {
    try {
      const paymentIntent = this.analyzePaymentIntent(message, details);
      
      switch (paymentIntent.type) {
        case 'payment_status':
          return await this.handlePaymentStatus(paymentIntent.orderId, userId);
        case 'refund_request':
          return await this.handleRefundRequest(paymentIntent.orderId, userId, paymentIntent.reason);
        case 'payment_methods':
          return await this.handlePaymentMethods();
        case 'cod_inquiry':
          return await this.handleCODInquiry();
        default:
          return await this.handleGeneralPaymentHelp();
      }

    } catch (error) {
      console.error('Payment assistance error:', error);
      return {
        response: "I'm having trouble with payment-related queries right now. Please contact our support team for immediate assistance.",
        type: 'error',
        suggestedActions: ['Contact Support', 'Call Us', 'Try Again']
      };
    }
  }

  // Agent Communication Handler
  async handleAgentCommunication(message, details, userId) {
    try {
      const orderId = this.extractOrderId(message, details);
      
      if (!orderId) {
        return {
          response: "I can help you connect with your delivery agent! 👨‍🚚\n\nPlease provide your order ID so I can find your assigned agent and their contact details.",
          type: 'info',
          suggestedActions: ['Enter Order ID', 'View My Orders']
        };
      }

      const orderResult = await this.orderService.getOrderDetails(orderId, userId);
      
      if (!orderResult.success || !orderResult.order.assignedAgent) {
        return {
          response: `I couldn't find an assigned agent for order ${orderId}. This might be because:\n\n• Order is still being processed\n• Agent hasn't been assigned yet\n• Order ID is incorrect\n\nPlease check your order status or contact support.`,
          type: 'info',
          suggestedActions: ['Track Order', 'Contact Support', 'Check Status']
        };
      }

      const agent = orderResult.order.assignedAgent;
      
      let response = `👨‍🚚 **Your Delivery Agent Details**\n\n`;
      response += `📋 **Order:** ${orderId}\n`;
      response += `👤 **Agent:** ${agent.name}\n`;
      response += `📞 **Phone:** ${agent.phone}\n`;
      if (agent.vehicleNumber) {
        response += `🚗 **Vehicle:** ${agent.vehicleNumber}\n`;
      }
      response += `\n💬 **You can:**\n`;
      response += `• Call directly for pickup/delivery coordination\n`;
      response += `• Share special delivery instructions\n`;
      response += `• Get real-time location updates\n`;
      response += `• Report any issues during delivery`;

      return {
        response,
        type: 'success',
        suggestedActions: ['Call Agent', 'Send Instructions', 'Track Live', 'Report Issue'],
        data: {
          agentPhone: agent.phone,
          agentName: agent.name,
          orderId
        }
      };

    } catch (error) {
      console.error('Agent communication error:', error);
      return {
        response: "I'm having trouble accessing agent information. Please try again or contact support.",
        type: 'error',
        suggestedActions: ['Try Again', 'Contact Support']
      };
    }
  }

  // Account Management Handler
  async handleAccountManagement(message, details, userId) {
    try {
      if (!userId) {
        return {
          response: "I can help you with account-related queries! 👤\n\nPlease log in to your account first so I can assist you with:\n\n• Profile updates\n• Address management\n• Order history\n• Notification preferences\n• Account settings",
          type: 'info',
          suggestedActions: ['Login', 'Sign Up', 'Reset Password']
        };
      }

      const accountIntent = this.analyzeAccountIntent(message, details);
      
      switch (accountIntent.type) {
        case 'profile_update':
          return await this.handleProfileUpdate(userId);
        case 'address_management':
          return await this.handleAddressManagement(userId);
        case 'order_history':
          return await this.handleOrderHistory(userId);
        case 'preferences':
          return await this.handlePreferences(userId);
        default:
          return await this.handleGeneralAccountHelp(userId);
      }

    } catch (error) {
      console.error('Account management error:', error);
      return {
        response: "I'm having trouble accessing account information. Please try again or contact support.",
        type: 'error',
        suggestedActions: ['Try Again', 'Contact Support']
      };
    }
  }

  // Utility Methods
  extractPricingParams(message, details) {
    const params = {
      weight: null,
      fromCity: null,
      toCity: null,
      serviceType: 'express'
    };

    // Extract weight
    const weightMatch = message.match(/(\d+(?:\.\d+)?)\s*kg/i);
    if (weightMatch) params.weight = parseFloat(weightMatch[1]);

    // Extract cities
    const cityPattern = /(delhi|mumbai|bangalore|chennai|kolkata|hyderabad|pune|ahmedabad|jaipur|lucknow)/gi;
    const cities = message.match(cityPattern);
    if (cities && cities.length >= 2) {
      params.fromCity = cities[0];
      params.toCity = cities[1];
    }

    // Extract service type
    if (message.includes('urgent') || message.includes('2 hour')) params.serviceType = 'urgent';
    else if (message.includes('same day')) params.serviceType = 'same_day';
    else if (message.includes('express') || message.includes('1 day')) params.serviceType = 'express';
    else if (message.includes('standard') || message.includes('3 day')) params.serviceType = 'standard';

    return params;
  }

  extractBookingData(message, details) {
    // This would extract booking information from the message
    // For now, return incomplete to guide the user through the process
    return {
      isComplete: false,
      senderDetails: {},
      recipientDetails: {},
      packageDetails: {},
      serviceType: 'express'
    };
  }

  async guideBookingProcess(bookingData, userId) {
    // Guide user through the booking process step by step
    return {
      response: "I'll help you book your delivery step by step! 📋\n\n**Step 1: Sender Details**\nPlease provide:\n• Your name\n• Phone number\n• Pickup address\n• City and pincode\n\n**Step 2: Recipient Details**\n• Recipient name\n• Phone number\n• Delivery address\n• City and pincode\n\n**Step 3: Package Details**\n• What are you sending?\n• Weight (in kg)\n• Dimensions (if large)\n• Any special handling needed?",
      type: 'info',
      suggestedActions: ['Use Saved Address', 'Enter Details', 'Quick Book']
    };
  }

  extractOrderId(message, details) {
    const orderIdMatch = message.match(/SW[A-Z0-9]{9}/i);
    return orderIdMatch ? orderIdMatch[0].toUpperCase() : null;
  }

  analyzePaymentIntent(message, details) {
    if (message.includes('refund')) {
      return { type: 'refund_request', orderId: this.extractOrderId(message, details) };
    }
    if (message.includes('payment status') || message.includes('paid')) {
      return { type: 'payment_status', orderId: this.extractOrderId(message, details) };
    }
    if (message.includes('cod') || message.includes('cash on delivery')) {
      return { type: 'cod_inquiry' };
    }
    if (message.includes('payment method')) {
      return { type: 'payment_methods' };
    }
    return { type: 'general_payment' };
  }

  analyzeAccountIntent(message, details) {
    if (message.includes('profile') || message.includes('update')) {
      return { type: 'profile_update' };
    }
    if (message.includes('address')) {
      return { type: 'address_management' };
    }
    if (message.includes('history') || message.includes('orders')) {
      return { type: 'order_history' };
    }
    if (message.includes('notification') || message.includes('preference')) {
      return { type: 'preferences' };
    }
    return { type: 'general_account' };
  }

  async handleGeneralInquiry(message, userId, context) {
    try {
      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: this.systemPrompt },
          { role: "user", content: message }
        ],
        temperature: 0.7,
        max_tokens: 400
      });

      const response = completion.choices[0].message.content;

      return {
        response,
        type: 'info',
        suggestedActions: ['Track Order', 'Get Pricing', 'Book Delivery', 'Contact Support']
      };

    } catch (error) {
      console.error('General inquiry error:', error);
      return {
        response: "I'm here to help with all your delivery needs! I can assist you with:\n\n📦 Order tracking and updates\n💰 Pricing and quotes\n🚚 Booking new deliveries\n💳 Payment and billing\n👨‍🚚 Agent communication\n👤 Account management\n\nWhat would you like help with today?",
        type: 'info',
        suggestedActions: ['Track Order', 'Get Pricing', 'Book Delivery', 'Contact Support']
      };
    }
  }

  // Additional helper methods for specific payment, account operations...
  async handlePaymentStatus(orderId, userId) {
    // Implementation for payment status check
    return {
      response: "Let me check your payment status...",
      type: 'info',
      suggestedActions: ['View Receipt', 'Contact Support']
    };
  }

  async handleGeneralPaymentHelp() {
    return {
      response: "💳 **Payment Options Available:**\n\n✅ **Online Payment:**\n• Credit/Debit Cards\n• Net Banking\n• UPI (GPay, PhonePe, Paytm)\n• Digital Wallets\n\n✅ **Cash on Delivery (COD)**\n• Pay when package is delivered\n• Available in most cities\n• Small COD charges may apply\n\n🔒 **Secure & Safe:**\n• 256-bit SSL encryption\n• PCI DSS compliant\n• Instant payment confirmation\n• Easy refund process",
      type: 'info',
      suggestedActions: ['Pay Online', 'Choose COD', 'Payment Help']
    };
  }

  async handleGeneralAccountHelp(userId) {
    const userResult = await this.userService.getUserProfile(userId);
    
    if (userResult.success) {
      const user = userResult.user;
      return {
        response: `👤 **Account Overview**\n\nHello ${user.name}! 👋\n\n📊 **Your Stats:**\n• Total Orders: ${user.statistics.totalOrders}\n• Loyalty Tier: ${user.statistics.loyaltyTier.toUpperCase()}\n• Total Spent: ₹${user.statistics.totalSpent}\n\n⚙️ **Quick Actions:**\n• Update profile information\n• Manage delivery addresses\n• View order history\n• Change notification preferences`,
        type: 'success',
        suggestedActions: ['Update Profile', 'Manage Addresses', 'Order History', 'Settings']
      };
    }

    return {
      response: "I can help you manage your account! What would you like to do?",
      type: 'info',
      suggestedActions: ['Update Profile', 'Manage Addresses', 'Order History', 'Settings']
    };
  }
}

module.exports = EnhancedAIAgentService;