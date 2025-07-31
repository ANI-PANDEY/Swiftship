const Order = require('../models/Order');
const User = require('../models/User');
const DeliveryAgent = require('../models/DeliveryAgent');
const NotificationService = require('./notificationService');
const PricingService = require('./pricingService');

class OrderService {
  constructor() {
    this.notificationService = new NotificationService();
    this.pricingService = new PricingService();
  }

  // Create new order with full validation and processing
  async createOrder(orderData, userId) {
    try {
      // Validate order data
      const validatedData = await this.validateOrderData(orderData);
      
      // Calculate pricing
      const pricing = await this.pricingService.calculatePricing({
        weight: validatedData.packageDetails.weight,
        dimensions: validatedData.packageDetails.dimensions,
        distance: validatedData.distance,
        serviceType: validatedData.serviceType,
        additionalServices: validatedData.additionalServices
      });

      // Generate unique order ID
      const orderId = this.generateOrderId();

      // Create order object
      const order = new Order({
        orderId,
        userId,
        senderDetails: validatedData.senderDetails,
        recipientDetails: validatedData.recipientDetails,
        packageDetails: validatedData.packageDetails,
        serviceType: validatedData.serviceType,
        pricing: pricing,
        status: 'pending',
        statusHistory: [{
          status: 'pending',
          timestamp: new Date(),
          description: 'Order created and pending confirmation'
        }],
        estimatedDelivery: this.calculateEstimatedDelivery(validatedData.serviceType),
        createdAt: new Date()
      });

      // Save order
      const savedOrder = await order.save();

      // Assign delivery agent
      const agent = await this.assignDeliveryAgent(savedOrder);
      if (agent) {
        savedOrder.assignedAgent = agent._id;
        await savedOrder.save();
      }

      // Send notifications
      await this.notificationService.sendOrderConfirmation(savedOrder);
      
      // Send SMS/WhatsApp notifications
      await this.notificationService.sendSMSNotification(
        validatedData.senderDetails.phone,
        `Order ${orderId} created successfully! Track at: ${process.env.FRONTEND_URL}/track/${orderId}`
      );

      return {
        success: true,
        order: savedOrder,
        message: 'Order created successfully',
        estimatedDelivery: savedOrder.estimatedDelivery,
        trackingUrl: `${process.env.FRONTEND_URL}/track/${orderId}`
      };

    } catch (error) {
      console.error('Order creation error:', error);
      throw new Error(`Failed to create order: ${error.message}`);
    }
  }

  // Get order with full details
  async getOrderDetails(orderId, userId = null) {
    try {
      const query = { orderId };
      if (userId) query.userId = userId;

      const order = await Order.findOne(query)
        .populate('userId', 'name email phone')
        .populate('assignedAgent', 'name phone vehicleNumber')
        .lean();

      if (!order) {
        return {
          success: false,
          message: 'Order not found'
        };
      }

      // Get real-time location if available
      const liveTracking = await this.getLiveTrackingData(orderId);

      return {
        success: true,
        order: {
          ...order,
          liveTracking,
          statusDescription: this.getStatusDescription(order.status),
          nextAction: this.getNextAction(order.status),
          canCancel: this.canCancelOrder(order.status),
          canModify: this.canModifyOrder(order.status)
        }
      };

    } catch (error) {
      console.error('Get order error:', error);
      throw new Error(`Failed to get order details: ${error.message}`);
    }
  }

  // Update order status with notifications
  async updateOrderStatus(orderId, newStatus, description, location = null) {
    try {
      const order = await Order.findOne({ orderId });
      if (!order) {
        throw new Error('Order not found');
      }

      // Update status
      order.status = newStatus;
      order.statusHistory.push({
        status: newStatus,
        timestamp: new Date(),
        description,
        location
      });

      // Update estimated delivery if needed
      if (newStatus === 'in_transit') {
        order.estimatedDelivery = this.recalculateDelivery(order);
      }

      await order.save();

      // Send notifications
      await this.notificationService.sendStatusUpdate(order, newStatus, description);

      // Send real-time updates via WebSocket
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
        message: 'Order status updated successfully',
        newStatus,
        description
      };

    } catch (error) {
      console.error('Update status error:', error);
      throw new Error(`Failed to update order status: ${error.message}`);
    }
  }

  // Cancel order with refund processing
  async cancelOrder(orderId, userId, reason) {
    try {
      const order = await Order.findOne({ orderId, userId });
      if (!order) {
        throw new Error('Order not found');
      }

      if (!this.canCancelOrder(order.status)) {
        throw new Error('Order cannot be cancelled at this stage');
      }

      // Update order status
      order.status = 'cancelled';
      order.cancellationReason = reason;
      order.statusHistory.push({
        status: 'cancelled',
        timestamp: new Date(),
        description: `Order cancelled by customer. Reason: ${reason}`
      });

      await order.save();

      // Process refund if payment was made
      if (order.paymentStatus === 'paid') {
        await this.processRefund(order);
      }

      // Notify customer and agent
      await this.notificationService.sendCancellationNotification(order, reason);

      return {
        success: true,
        message: 'Order cancelled successfully',
        refundStatus: order.paymentStatus === 'paid' ? 'processing' : 'not_applicable'
      };

    } catch (error) {
      console.error('Cancel order error:', error);
      throw new Error(`Failed to cancel order: ${error.message}`);
    }
  }

  // Get user's order history
  async getUserOrders(userId, page = 1, limit = 10, status = null) {
    try {
      const query = { userId };
      if (status) query.status = status;

      const orders = await Order.find(query)
        .populate('assignedAgent', 'name phone')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .lean();

      const total = await Order.countDocuments(query);

      return {
        success: true,
        orders: orders.map(order => ({
          ...order,
          statusDescription: this.getStatusDescription(order.status),
          canTrack: ['confirmed', 'picked_up', 'in_transit'].includes(order.status)
        })),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };

    } catch (error) {
      console.error('Get user orders error:', error);
      throw new Error(`Failed to get user orders: ${error.message}`);
    }
  }

  // Assign delivery agent based on location and availability
  async assignDeliveryAgent(order) {
    try {
      // Find available agents near pickup location
      const agents = await DeliveryAgent.find({
        status: 'available',
        serviceAreas: {
          $in: [order.senderDetails.city, order.senderDetails.area]
        }
      }).sort({ rating: -1, completedDeliveries: -1 });

      if (agents.length === 0) {
        // No agents available, add to queue
        await this.addToAgentQueue(order);
        return null;
      }

      // Assign best available agent
      const selectedAgent = agents[0];
      selectedAgent.status = 'assigned';
      selectedAgent.currentOrders.push(order._id);
      await selectedAgent.save();

      // Notify agent
      await this.notificationService.sendAgentAssignment(selectedAgent, order);

      return selectedAgent;

    } catch (error) {
      console.error('Agent assignment error:', error);
      return null;
    }
  }

  // Get live tracking data
  async getLiveTrackingData(orderId) {
    try {
      const order = await Order.findOne({ orderId }).populate('assignedAgent');
      if (!order || !order.assignedAgent) {
        return null;
      }

      // In a real implementation, this would connect to GPS tracking
      return {
        agentLocation: {
          lat: 28.6139 + (Math.random() - 0.5) * 0.01,
          lng: 77.2090 + (Math.random() - 0.5) * 0.01
        },
        agentName: order.assignedAgent.name,
        agentPhone: order.assignedAgent.phone,
        vehicleNumber: order.assignedAgent.vehicleNumber,
        estimatedArrival: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
        lastUpdated: new Date()
      };

    } catch (error) {
      console.error('Live tracking error:', error);
      return null;
    }
  }

  // Utility methods
  generateOrderId() {
    const prefix = 'SW';
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `${prefix}${timestamp}${random}`;
  }

  validateOrderData(data) {
    // Comprehensive validation
    const required = ['senderDetails', 'recipientDetails', 'packageDetails', 'serviceType'];
    for (const field of required) {
      if (!data[field]) {
        throw new Error(`${field} is required`);
      }
    }

    // Validate phone numbers
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(data.senderDetails.phone)) {
      throw new Error('Invalid sender phone number');
    }
    if (!phoneRegex.test(data.recipientDetails.phone)) {
      throw new Error('Invalid recipient phone number');
    }

    // Validate package weight
    if (data.packageDetails.weight <= 0 || data.packageDetails.weight > 50) {
      throw new Error('Package weight must be between 0.1kg and 50kg');
    }

    return data;
  }

  calculateEstimatedDelivery(serviceType) {
    const now = new Date();
    const deliveryTimes = {
      'urgent': 2 * 60 * 60 * 1000, // 2 hours
      'same_day': 8 * 60 * 60 * 1000, // 8 hours
      'express': 24 * 60 * 60 * 1000, // 1 day
      'standard': 3 * 24 * 60 * 60 * 1000 // 3 days
    };

    return new Date(now.getTime() + (deliveryTimes[serviceType] || deliveryTimes.standard));
  }

  getStatusDescription(status) {
    const descriptions = {
      'pending': 'Order received and being processed',
      'confirmed': 'Order confirmed and agent assigned',
      'picked_up': 'Package picked up from sender',
      'in_transit': 'Package is on the way to destination',
      'out_for_delivery': 'Package is out for delivery',
      'delivered': 'Package delivered successfully',
      'cancelled': 'Order has been cancelled',
      'failed': 'Delivery attempt failed'
    };
    return descriptions[status] || 'Status unknown';
  }

  getNextAction(status) {
    const actions = {
      'pending': 'Waiting for confirmation',
      'confirmed': 'Agent will contact you for pickup',
      'picked_up': 'Package is being transported',
      'in_transit': 'Package is on the way',
      'out_for_delivery': 'Prepare to receive package',
      'delivered': 'Order completed',
      'cancelled': 'Order cancelled',
      'failed': 'Contact support for redelivery'
    };
    return actions[status] || 'Contact support';
  }

  canCancelOrder(status) {
    return ['pending', 'confirmed'].includes(status);
  }

  canModifyOrder(status) {
    return ['pending'].includes(status);
  }

  async processRefund(order) {
    // Integrate with payment gateway for refund
    // This is a placeholder for actual payment processing
    console.log(`Processing refund for order ${order.orderId}`);
    return { success: true, refundId: 'RF' + Date.now() };
  }

  async addToAgentQueue(order) {
    // Add order to agent assignment queue
    console.log(`Added order ${order.orderId} to agent queue`);
  }

  recalculateDelivery(order) {
    // Recalculate delivery time based on current status
    const now = new Date();
    const remainingTime = {
      'in_transit': 4 * 60 * 60 * 1000, // 4 hours
      'out_for_delivery': 2 * 60 * 60 * 1000 // 2 hours
    };
    return new Date(now.getTime() + (remainingTime[order.status] || 0));
  }
}

module.exports = OrderService;