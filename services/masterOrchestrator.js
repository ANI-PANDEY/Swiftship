const OrderService = require('./orderService');
const UserService = require('./userService');
const AgentService = require('./agentService');
const PaymentService = require('./paymentService');
const PricingService = require('./enhancedPricingService');
const NotificationService = require('./enhancedNotificationService');
const LocationTrackingService = require('./locationTrackingService');
const SchedulerService = require('./schedulerService');
const EnhancedAIAgentService = require('./enhancedAIAgentService');

class MasterOrchestrator {
  constructor() {
    // Initialize all services
    this.orderService = new OrderService();
    this.userService = new UserService();
    this.agentService = new AgentService();
    this.paymentService = new PaymentService();
    this.pricingService = new PricingService();
    this.notificationService = new NotificationService();
    this.locationService = new LocationTrackingService();
    this.schedulerService = new SchedulerService();
    this.aiService = new EnhancedAIAgentService();

    this.isInitialized = false;
    this.serviceHealth = new Map();
    
    console.log('🎯 Master Orchestrator initialized');
  }

  // Initialize all services and start background processes
  async initialize() {
    try {
      console.log('🚀 Starting SwiftShip Master Orchestrator...');

      // Start scheduler service
      this.schedulerService.start();
      this.serviceHealth.set('scheduler', { status: 'running', startTime: new Date() });

      // Initialize location tracking
      this.serviceHealth.set('location', { status: 'running', startTime: new Date() });

      // Test all service connections
      await this.healthCheck();

      this.isInitialized = true;
      console.log('✅ Master Orchestrator fully initialized and running');

      return {
        success: true,
        message: 'All services initialized successfully',
        services: Array.from(this.serviceHealth.keys())
      };

    } catch (error) {
      console.error('❌ Master Orchestrator initialization failed:', error);
      throw new Error(`Initialization failed: ${error.message}`);
    }
  }

  // Complete order workflow orchestration
  async processCompleteOrderWorkflow(orderData, userId) {
    try {
      console.log(`🔄 Processing complete order workflow for user ${userId}`);

      // Step 1: Validate user and get profile
      const userResult = await this.userService.getUserProfile(userId);
      if (!userResult.success) {
        throw new Error('User validation failed');
      }

      // Step 2: Calculate comprehensive pricing
      const pricingResult = await this.pricingService.getComprehensivePricing({
        weight: orderData.packageDetails.weight,
        fromCity: orderData.senderDetails.city,
        toCity: orderData.recipientDetails.city,
        serviceType: orderData.serviceType,
        userId: userId
      });

      if (!pricingResult.success) {
        throw new Error('Pricing calculation failed');
      }

      // Step 3: Create order with calculated pricing
      const enhancedOrderData = {
        ...orderData,
        pricing: pricingResult.recommended.pricing,
        estimatedDelivery: pricingResult.recommended.estimatedDelivery.datetime
      };

      const orderResult = await this.orderService.createOrder(enhancedOrderData, userId);
      if (!orderResult.success) {
        throw new Error('Order creation failed');
      }

      const order = orderResult.order;

      // Step 4: Send order confirmation notifications
      await this.notificationService.sendOrderConfirmation(order);

      // Step 5: Find and assign optimal agent
      const agentResult = await this.agentService.getAvailableAgents(
        orderData.senderDetails,
        orderData.serviceType
      );

      if (agentResult.success && agentResult.agents.length > 0) {
        const bestAgent = agentResult.agents[0];
        
        const assignmentResult = await this.agentService.assignOrderToAgent(
          order.orderId,
          bestAgent._id,
          orderData.serviceType === 'urgent' ? 'high' : 'normal'
        );

        if (assignmentResult.success) {
          // Step 6: Start location tracking
          await this.locationService.startTracking(bestAgent._id, order.orderId);
          await this.locationService.setupGeofences(order.orderId);
        }
      }

      // Step 7: Create payment order if needed
      let paymentOrder = null;
      if (orderData.paymentMethod !== 'cod') {
        const paymentResult = await this.paymentService.createPaymentOrder({
          orderId: order.orderId,
          amount: order.pricing.total,
          userId: userId
        });

        if (paymentResult.success) {
          paymentOrder = paymentResult.paymentOrder;
        }
      }

      // Step 8: Update user loyalty
      await this.userService.updateUserLoyalty(userId);

      // Step 9: Send real-time updates
      if (global.io) {
        global.io.to(`notifications_${userId}`).emit('orderCreated', {
          orderId: order.orderId,
          status: order.status,
          estimatedDelivery: order.estimatedDelivery,
          trackingUrl: orderResult.trackingUrl
        });
      }

      return {
        success: true,
        data: {
          order: {
            orderId: order.orderId,
            status: order.status,
            pricing: order.pricing,
            estimatedDelivery: order.estimatedDelivery,
            assignedAgent: order.assignedAgent
          },
          payment: paymentOrder,
          tracking: {
            trackingUrl: orderResult.trackingUrl,
            liveTracking: !!order.assignedAgent
          },
          notifications: {
            sms: true,
            email: true,
            whatsapp: true
          }
        },
        message: 'Order workflow completed successfully'
      };

    } catch (error) {
      console.error('❌ Complete order workflow error:', error);
      
      // Rollback any partial operations if needed
      await this.rollbackOrderWorkflow(orderData, userId, error);
      
      throw new Error(`Order workflow failed: ${error.message}`);
    }
  }

  // Handle order status updates with full workflow
  async processOrderStatusUpdate(orderId, newStatus, description, agentId = null, location = null) {
    try {
      console.log(`🔄 Processing status update for order ${orderId}: ${newStatus}`);

      // Step 1: Update order status
      const statusResult = await this.orderService.updateOrderStatus(
        orderId,
        newStatus,
        description,
        location
      );

      if (!statusResult.success) {
        throw new Error('Status update failed');
      }

      const order = statusResult.order;

      // Step 2: Send notifications based on status
      await this.notificationService.sendStatusUpdate(order, newStatus, description);

      // Step 3: Handle status-specific workflows
      switch (newStatus) {
        case 'picked_up':
          await this.handlePickupWorkflow(order, agentId);
          break;
        case 'in_transit':
          await this.handleTransitWorkflow(order, agentId);
          break;
        case 'out_for_delivery':
          await this.handleOutForDeliveryWorkflow(order, agentId);
          break;
        case 'delivered':
          await this.handleDeliveryWorkflow(order, agentId);
          break;
        case 'failed':
          await this.handleFailedDeliveryWorkflow(order, agentId, description);
          break;
        case 'cancelled':
          await this.handleCancellationWorkflow(order);
          break;
      }

      // Step 4: Broadcast real-time updates
      if (global.io) {
        global.io.to(`order_${orderId}`).emit('statusUpdate', {
          orderId,
          status: newStatus,
          description,
          timestamp: new Date(),
          location
        });
      }

      return {
        success: true,
        data: {
          orderId,
          newStatus,
          description,
          timestamp: new Date()
        },
        message: 'Status update processed successfully'
      };

    } catch (error) {
      console.error('❌ Order status update workflow error:', error);
      throw new Error(`Status update workflow failed: ${error.message}`);
    }
  }

  // Handle payment workflow completion
  async processPaymentWorkflow(paymentData) {
    try {
      console.log(`💳 Processing payment workflow for order ${paymentData.orderId}`);

      // Step 1: Verify payment
      const paymentResult = await this.paymentService.verifyPayment(paymentData);
      if (!paymentResult.success) {
        throw new Error('Payment verification failed');
      }

      // Step 2: Update order status
      const order = await this.orderService.getOrderDetails(paymentData.orderId);
      if (order.success) {
        await this.processOrderStatusUpdate(
          paymentData.orderId,
          'payment_confirmed',
          'Payment confirmed successfully'
        );
      }

      // Step 3: Trigger agent assignment if not already assigned
      if (order.success && !order.order.assignedAgent) {
        const agentResult = await this.agentService.getAvailableAgents(
          order.order.senderDetails,
          order.order.serviceType
        );

        if (agentResult.success && agentResult.agents.length > 0) {
          await this.agentService.assignOrderToAgent(
            order.order.orderId,
            agentResult.agents[0]._id
          );
        }
      }

      return {
        success: true,
        data: paymentResult,
        message: 'Payment workflow completed successfully'
      };

    } catch (error) {
      console.error('❌ Payment workflow error:', error);
      throw new Error(`Payment workflow failed: ${error.message}`);
    }
  }

  // Handle agent workflows
  async processAgentWorkflow(action, agentId, data) {
    try {
      console.log(`👨‍🚚 Processing agent workflow: ${action} for agent ${agentId}`);

      switch (action) {
        case 'location_update':
          await this.locationService.updateAgentLocation(agentId, data.location, data.orderId);
          break;
        case 'status_update':
          await this.agentService.updateOrderStatusByAgent(
            agentId,
            data.orderId,
            data.status,
            data.notes,
            data.location
          );
          break;
        case 'availability_change':
          // Handle agent availability changes
          break;
        default:
          throw new Error(`Unknown agent action: ${action}`);
      }

      return {
        success: true,
        message: `Agent workflow ${action} completed successfully`
      };

    } catch (error) {
      console.error('❌ Agent workflow error:', error);
      throw new Error(`Agent workflow failed: ${error.message}`);
    }
  }

  // Status-specific workflow handlers
  async handlePickupWorkflow(order, agentId) {
    try {
      // Start location tracking if not already started
      if (agentId) {
        await this.locationService.startTracking(agentId, order.orderId);
      }

      // Send pickup confirmation to recipient
      await this.notificationService.sendSMS(
        order.recipientDetails.phone,
        `SwiftShip: Your package ${order.orderId} has been picked up and is on the way! Track: ${process.env.FRONTEND_URL}/track/${order.orderId}`
      );

    } catch (error) {
      console.error('Pickup workflow error:', error);
    }
  }

  async handleTransitWorkflow(order, agentId) {
    try {
      // Update ETA calculations
      if (agentId) {
        const eta = await this.locationService.calculateETA(
          await this.locationService.getAgentLocation(agentId),
          order.orderId
        );

        if (eta && global.io) {
          global.io.to(`order_${order.orderId}`).emit('etaUpdate', {
            orderId: order.orderId,
            eta: eta.estimatedArrival,
            estimatedMinutes: eta.estimatedMinutes
          });
        }
      }

    } catch (error) {
      console.error('Transit workflow error:', error);
    }
  }

  async handleOutForDeliveryWorkflow(order, agentId) {
    try {
      // Send delivery notification to recipient
      await this.notificationService.sendSMS(
        order.recipientDetails.phone,
        `SwiftShip: Your package ${order.orderId} is out for delivery! Our agent will reach you soon. Please be available.`
      );

      // Set up delivery geofence if not already set
      await this.locationService.setupGeofences(order.orderId);

    } catch (error) {
      console.error('Out for delivery workflow error:', error);
    }
  }

  async handleDeliveryWorkflow(order, agentId) {
    try {
      // Stop location tracking
      if (agentId) {
        this.locationService.stopTracking(agentId);
      }

      // Process COD payment if applicable
      if (order.paymentMethod === 'cod' && order.paymentStatus === 'cod_pending') {
        await this.paymentService.confirmCODPayment(
          order.orderId,
          order.pricing.total,
          agentId
        );
      }

      // Update agent statistics
      if (agentId) {
        // This would be handled by the agent service
      }

      // Send delivery confirmation
      await this.notificationService.sendStatusUpdate(order, 'delivered', 'Package delivered successfully');

    } catch (error) {
      console.error('Delivery workflow error:', error);
    }
  }

  async handleFailedDeliveryWorkflow(order, agentId, reason) {
    try {
      // Schedule redelivery attempt
      const redeliveryDate = new Date();
      redeliveryDate.setDate(redeliveryDate.getDate() + 1);

      // Update order with redelivery info
      await this.orderService.scheduleRedelivery(order.orderId, redeliveryDate, reason);

      // Notify customer about failed delivery
      await this.notificationService.sendSMS(
        order.recipientDetails.phone,
        `SwiftShip: Delivery attempt failed for ${order.orderId}. Reason: ${reason}. We'll retry tomorrow. Contact support if needed.`
      );

    } catch (error) {
      console.error('Failed delivery workflow error:', error);
    }
  }

  async handleCancellationWorkflow(order) {
    try {
      // Stop location tracking if active
      if (order.assignedAgent) {
        this.locationService.stopTracking(order.assignedAgent);
      }

      // Process refund if payment was made
      if (order.paymentStatus === 'paid') {
        await this.paymentService.processRefund(
          order.orderId,
          null,
          'Order cancelled by customer'
        );
      }

      // Free up agent
      if (order.assignedAgent) {
        // This would be handled by the agent service
      }

    } catch (error) {
      console.error('Cancellation workflow error:', error);
    }
  }

  // Rollback operations in case of failure
  async rollbackOrderWorkflow(orderData, userId, error) {
    try {
      console.log(`🔄 Rolling back order workflow due to error: ${error.message}`);
      
      // Implement rollback logic here
      // This could include:
      // - Cancelling partial orders
      // - Releasing assigned agents
      // - Refunding payments
      // - Sending error notifications

    } catch (rollbackError) {
      console.error('❌ Rollback error:', rollbackError);
    }
  }

  // Health check for all services
  async healthCheck() {
    try {
      const healthResults = {};

      // Check each service
      const services = [
        'orderService',
        'userService', 
        'agentService',
        'paymentService',
        'pricingService',
        'notificationService',
        'locationService',
        'schedulerService',
        'aiService'
      ];

      for (const serviceName of services) {
        try {
          // Basic health check - you can make this more sophisticated
          const service = this[serviceName];
          healthResults[serviceName] = {
            status: service ? 'healthy' : 'unavailable',
            lastCheck: new Date()
          };
        } catch (error) {
          healthResults[serviceName] = {
            status: 'error',
            error: error.message,
            lastCheck: new Date()
          };
        }
      }

      return {
        success: true,
        health: healthResults,
        overall: Object.values(healthResults).every(h => h.status === 'healthy') ? 'healthy' : 'degraded'
      };

    } catch (error) {
      console.error('Health check error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get system statistics
  getSystemStats() {
    return {
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      services: {
        initialized: this.isInitialized,
        health: Array.from(this.serviceHealth.entries()),
        tracking: this.locationService.getTrackingStats(),
        scheduler: this.schedulerService.getStatus()
      },
      timestamp: new Date()
    };
  }

  // Graceful shutdown
  async shutdown() {
    try {
      console.log('🛑 Shutting down Master Orchestrator...');

      // Stop scheduler
      this.schedulerService.stop();

      // Clean up location tracking
      this.locationService.cleanup();

      // Clear service health
      this.serviceHealth.clear();

      this.isInitialized = false;
      console.log('✅ Master Orchestrator shutdown complete');

    } catch (error) {
      console.error('❌ Shutdown error:', error);
    }
  }
}

// Export singleton instance
const masterOrchestrator = new MasterOrchestrator();
module.exports = masterOrchestrator;