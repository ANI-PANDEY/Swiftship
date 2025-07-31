const DeliveryAgent = require('../models/DeliveryAgent');
const Order = require('../models/Order');
const User = require('../models/User');
const NotificationService = require('./enhancedNotificationService');

class AgentService {
  constructor() {
    this.notificationService = new NotificationService();
  }

  // Register new delivery agent
  async registerAgent(agentData) {
    try {
      // Validate agent data
      this.validateAgentData(agentData);

      // Check if agent already exists
      const existingAgent = await DeliveryAgent.findOne({
        $or: [
          { email: agentData.email },
          { phone: agentData.phone },
          { licenseNumber: agentData.licenseNumber }
        ]
      });

      if (existingAgent) {
        throw new Error('Agent with this email, phone, or license already exists');
      }

      // Create agent profile
      const agent = new DeliveryAgent({
        ...agentData,
        status: 'pending_verification',
        joinedDate: new Date(),
        rating: 5.0,
        completedDeliveries: 0,
        currentOrders: [],
        earnings: {
          today: 0,
          thisWeek: 0,
          thisMonth: 0,
          total: 0
        }
      });

      await agent.save();

      // Send welcome notification
      await this.sendWelcomeNotification(agent);

      return {
        success: true,
        agent: {
          id: agent._id,
          name: agent.name,
          phone: agent.phone,
          status: agent.status
        },
        message: 'Agent registered successfully. Verification pending.'
      };

    } catch (error) {
      console.error('Agent registration error:', error);
      throw new Error(`Failed to register agent: ${error.message}`);
    }
  }

  // Get available agents for assignment
  async getAvailableAgents(location, serviceType = null) {
    try {
      const query = {
        status: 'available',
        isActive: true,
        $or: [
          { 'serviceAreas.city': location.city },
          { 'serviceAreas.area': location.area }
        ]
      };

      // Filter by service type if specified
      if (serviceType) {
        query.serviceTypes = serviceType;
      }

      const agents = await DeliveryAgent.find(query)
        .select('name phone vehicleNumber rating completedDeliveries currentLocation serviceTypes')
        .sort({ 
          rating: -1, 
          completedDeliveries: -1,
          'currentOrders.length': 1 
        })
        .limit(10);

      // Calculate distance and availability score
      const agentsWithScore = agents.map(agent => ({
        ...agent.toObject(),
        distance: this.calculateDistance(location, agent.currentLocation),
        availabilityScore: this.calculateAvailabilityScore(agent),
        estimatedArrival: this.estimateArrivalTime(location, agent.currentLocation)
      }));

      // Sort by best match (distance + rating + availability)
      agentsWithScore.sort((a, b) => {
        const scoreA = (a.rating * 0.4) + (a.availabilityScore * 0.3) + ((10 - a.distance) * 0.3);
        const scoreB = (b.rating * 0.4) + (b.availabilityScore * 0.3) + ((10 - b.distance) * 0.3);
        return scoreB - scoreA;
      });

      return {
        success: true,
        agents: agentsWithScore,
        total: agentsWithScore.length
      };

    } catch (error) {
      console.error('Get available agents error:', error);
      throw new Error('Failed to get available agents');
    }
  }

  // Assign order to agent
  async assignOrderToAgent(orderId, agentId, priority = 'normal') {
    try {
      const order = await Order.findOne({ orderId });
      const agent = await DeliveryAgent.findById(agentId);

      if (!order) {
        throw new Error('Order not found');
      }

      if (!agent) {
        throw new Error('Agent not found');
      }

      if (agent.status !== 'available') {
        throw new Error('Agent is not available');
      }

      // Check agent capacity
      if (agent.currentOrders.length >= agent.maxOrders) {
        throw new Error('Agent has reached maximum order capacity');
      }

      // Update order
      order.assignedAgent = agentId;
      order.status = 'confirmed';
      order.priority = priority;
      order.statusHistory.push({
        status: 'confirmed',
        timestamp: new Date(),
        description: `Order assigned to agent ${agent.name}`,
        agentId: agentId
      });

      await order.save();

      // Update agent
      agent.currentOrders.push(order._id);
      if (agent.currentOrders.length >= agent.maxOrders) {
        agent.status = 'busy';
      }
      agent.lastAssignedAt = new Date();

      await agent.save();

      // Send notifications
      await this.notificationService.sendAgentAssignment(agent, order);

      // Send real-time update
      if (global.io) {
        global.io.to(`agent_${agentId}`).emit('newOrderAssigned', {
          orderId: order.orderId,
          priority,
          pickupLocation: order.senderDetails,
          deliveryLocation: order.recipientDetails,
          estimatedEarning: this.calculateOrderEarning(order)
        });
      }

      return {
        success: true,
        message: 'Order assigned successfully',
        assignment: {
          orderId: order.orderId,
          agentName: agent.name,
          agentPhone: agent.phone,
          estimatedPickup: this.estimatePickupTime(agent.currentLocation, order.senderDetails)
        }
      };

    } catch (error) {
      console.error('Order assignment error:', error);
      throw new Error(`Failed to assign order: ${error.message}`);
    }
  }

  // Update agent location
  async updateAgentLocation(agentId, location) {
    try {
      const agent = await DeliveryAgent.findById(agentId);
      if (!agent) {
        throw new Error('Agent not found');
      }

      // Update location
      agent.currentLocation = {
        latitude: location.lat,
        longitude: location.lng,
        address: location.address,
        lastUpdated: new Date()
      };

      await agent.save();

      // Update real-time tracking for assigned orders
      const orders = await Order.find({ 
        assignedAgent: agentId, 
        status: { $in: ['confirmed', 'picked_up', 'in_transit'] }
      });

      for (const order of orders) {
        if (global.io) {
          global.io.to(`order_${order.orderId}`).emit('agentLocationUpdate', {
            orderId: order.orderId,
            agentLocation: location,
            timestamp: new Date()
          });
        }
      }

      return {
        success: true,
        message: 'Location updated successfully'
      };

    } catch (error) {
      console.error('Update agent location error:', error);
      throw new Error('Failed to update agent location');
    }
  }

  // Update order status by agent
  async updateOrderStatusByAgent(agentId, orderId, newStatus, notes = '', location = null) {
    try {
      const agent = await DeliveryAgent.findById(agentId);
      const order = await Order.findOne({ orderId, assignedAgent: agentId });

      if (!agent) {
        throw new Error('Agent not found');
      }

      if (!order) {
        throw new Error('Order not found or not assigned to this agent');
      }

      // Validate status transition
      if (!this.isValidStatusTransition(order.status, newStatus)) {
        throw new Error(`Invalid status transition from ${order.status} to ${newStatus}`);
      }

      // Update order status
      order.status = newStatus;
      order.statusHistory.push({
        status: newStatus,
        timestamp: new Date(),
        description: notes || this.getDefaultStatusDescription(newStatus),
        location: location,
        updatedBy: agentId
      });

      // Handle specific status updates
      switch (newStatus) {
        case 'picked_up':
          order.pickedUpAt = new Date();
          break;
        case 'delivered':
          order.deliveredAt = new Date();
          await this.completeDelivery(agent, order, notes);
          break;
        case 'failed':
          await this.handleFailedDelivery(agent, order, notes);
          break;
      }

      await order.save();

      // Send notifications
      await this.notificationService.sendStatusUpdate(order, newStatus, notes);

      // Update agent statistics
      await this.updateAgentStats(agent, newStatus);

      return {
        success: true,
        message: 'Order status updated successfully',
        newStatus,
        timestamp: new Date()
      };

    } catch (error) {
      console.error('Update order status error:', error);
      throw new Error(`Failed to update order status: ${error.message}`);
    }
  }

  // Get agent dashboard data
  async getAgentDashboard(agentId) {
    try {
      const agent = await DeliveryAgent.findById(agentId)
        .populate('currentOrders', 'orderId status senderDetails recipientDetails pricing')
        .lean();

      if (!agent) {
        throw new Error('Agent not found');
      }

      // Get today's statistics
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const todayStats = await Order.aggregate([
        {
          $match: {
            assignedAgent: agentId,
            createdAt: { $gte: today }
          }
        },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            earnings: { $sum: '$agentEarning' }
          }
        }
      ]);

      // Get pending orders
      const pendingOrders = await Order.find({
        assignedAgent: agentId,
        status: { $in: ['confirmed', 'picked_up', 'in_transit'] }
      }).select('orderId status senderDetails recipientDetails estimatedDelivery priority');

      // Calculate performance metrics
      const performanceMetrics = await this.calculateAgentPerformance(agentId);

      return {
        success: true,
        dashboard: {
          agent: {
            name: agent.name,
            rating: agent.rating,
            status: agent.status,
            completedDeliveries: agent.completedDeliveries
          },
          todayStats: {
            totalOrders: todayStats.reduce((sum, stat) => sum + stat.count, 0),
            completedOrders: todayStats.find(s => s._id === 'delivered')?.count || 0,
            earnings: todayStats.reduce((sum, stat) => sum + (stat.earnings || 0), 0)
          },
          pendingOrders,
          performanceMetrics,
          earnings: agent.earnings
        }
      };

    } catch (error) {
      console.error('Get agent dashboard error:', error);
      throw new Error('Failed to get agent dashboard');
    }
  }

  // Get agent performance analytics
  async getAgentPerformance(agentId, timeframe = '30d') {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(timeframe));

      const performance = await Order.aggregate([
        {
          $match: {
            assignedAgent: agentId,
            createdAt: { $gte: startDate }
          }
        },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            completedOrders: {
              $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] }
            },
            failedOrders: {
              $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] }
            },
            totalEarnings: { $sum: '$agentEarning' },
            avgDeliveryTime: { $avg: '$deliveryTime' },
            avgRating: { $avg: '$customerRating' }
          }
        }
      ]);

      const stats = performance[0] || {
        totalOrders: 0,
        completedOrders: 0,
        failedOrders: 0,
        totalEarnings: 0,
        avgDeliveryTime: 0,
        avgRating: 0
      };

      // Calculate success rate
      stats.successRate = stats.totalOrders > 0 ? 
        (stats.completedOrders / stats.totalOrders) * 100 : 0;

      return {
        success: true,
        performance: stats,
        timeframe
      };

    } catch (error) {
      console.error('Get agent performance error:', error);
      throw new Error('Failed to get agent performance');
    }
  }

  // Utility methods
  validateAgentData(data) {
    const required = ['name', 'phone', 'email', 'licenseNumber', 'vehicleType', 'vehicleNumber'];
    for (const field of required) {
      if (!data[field]) {
        throw new Error(`${field} is required`);
      }
    }

    // Validate phone number
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(data.phone)) {
      throw new Error('Invalid phone number');
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
      throw new Error('Invalid email address');
    }
  }

  calculateDistance(location1, location2) {
    // Simple distance calculation (in km)
    // In production, use proper geolocation services
    const lat1 = location1.latitude || location1.lat;
    const lon1 = location1.longitude || location1.lng;
    const lat2 = location2.latitude || location2.lat;
    const lon2 = location2.longitude || location2.lng;

    if (!lat1 || !lon1 || !lat2 || !lon2) return 10; // Default distance

    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  calculateAvailabilityScore(agent) {
    const maxOrders = agent.maxOrders || 5;
    const currentLoad = agent.currentOrders.length;
    return ((maxOrders - currentLoad) / maxOrders) * 10;
  }

  estimateArrivalTime(destination, agentLocation) {
    const distance = this.calculateDistance(destination, agentLocation);
    const avgSpeed = 30; // km/h average speed in city
    const timeInHours = distance / avgSpeed;
    const arrivalTime = new Date();
    arrivalTime.setMinutes(arrivalTime.getMinutes() + (timeInHours * 60));
    return arrivalTime;
  }

  estimatePickupTime(agentLocation, pickupLocation) {
    return this.estimateArrivalTime(pickupLocation, agentLocation);
  }

  calculateOrderEarning(order) {
    // Calculate agent earning based on order value and distance
    const baseEarning = order.pricing.total * 0.15; // 15% of order value
    const distanceBonus = order.distance > 10 ? 20 : 0;
    const serviceBonus = order.serviceType === 'urgent' ? 50 : 0;
    return baseEarning + distanceBonus + serviceBonus;
  }

  isValidStatusTransition(currentStatus, newStatus) {
    const validTransitions = {
      'confirmed': ['picked_up', 'cancelled'],
      'picked_up': ['in_transit', 'failed'],
      'in_transit': ['out_for_delivery', 'failed'],
      'out_for_delivery': ['delivered', 'failed']
    };

    return validTransitions[currentStatus]?.includes(newStatus) || false;
  }

  getDefaultStatusDescription(status) {
    const descriptions = {
      'picked_up': 'Package picked up from sender',
      'in_transit': 'Package is on the way to destination',
      'out_for_delivery': 'Package is out for delivery',
      'delivered': 'Package delivered successfully',
      'failed': 'Delivery attempt failed'
    };
    return descriptions[status] || `Status updated to ${status}`;
  }

  async completeDelivery(agent, order, notes) {
    // Remove order from agent's current orders
    agent.currentOrders = agent.currentOrders.filter(
      orderId => !orderId.equals(order._id)
    );

    // Update agent statistics
    agent.completedDeliveries += 1;
    agent.status = 'available';

    // Update earnings
    const earning = this.calculateOrderEarning(order);
    agent.earnings.today += earning;
    agent.earnings.thisWeek += earning;
    agent.earnings.thisMonth += earning;
    agent.earnings.total += earning;

    await agent.save();

    // Update order with agent earning
    order.agentEarning = earning;
    order.deliveryNotes = notes;
  }

  async handleFailedDelivery(agent, order, reason) {
    // Update agent status
    agent.status = 'available';
    agent.currentOrders = agent.currentOrders.filter(
      orderId => !orderId.equals(order._id)
    );

    await agent.save();

    // Schedule redelivery attempt
    order.failureReason = reason;
    order.redeliveryScheduled = new Date(Date.now() + 24 * 60 * 60 * 1000); // Next day
  }

  async updateAgentStats(agent, status) {
    if (status === 'delivered') {
      agent.completedDeliveries += 1;
    }
    await agent.save();
  }

  async calculateAgentPerformance(agentId) {
    // Calculate various performance metrics
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const orders = await Order.find({
      assignedAgent: agentId,
      createdAt: { $gte: thirtyDaysAgo }
    });

    const totalOrders = orders.length;
    const completedOrders = orders.filter(o => o.status === 'delivered').length;
    const onTimeDeliveries = orders.filter(o => 
      o.status === 'delivered' && o.deliveredAt <= o.estimatedDelivery
    ).length;

    return {
      totalOrders,
      completedOrders,
      successRate: totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0,
      onTimeRate: completedOrders > 0 ? (onTimeDeliveries / completedOrders) * 100 : 0,
      avgRating: orders.reduce((sum, o) => sum + (o.customerRating || 5), 0) / totalOrders || 5
    };
  }

  async sendWelcomeNotification(agent) {
    // Send welcome SMS to new agent
    await this.notificationService.sendSMS(
      agent.phone,
      `Welcome to SwiftShip, ${agent.name}! Your agent account is under verification. You'll be notified once approved.`
    );
  }
}

module.exports = AgentService;