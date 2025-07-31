const DeliveryAgent = require('../models/DeliveryAgent');
const Order = require('../models/Order');
const axios = require('axios');

class LocationTrackingService {
  constructor() {
    this.trackingIntervals = new Map(); // Store active tracking intervals
    this.locationCache = new Map(); // Cache recent locations
    this.geofences = new Map(); // Store geofence data
  }

  // Start tracking an agent's location
  async startTracking(agentId, orderId) {
    try {
      console.log(`📍 Starting location tracking for agent ${agentId}, order ${orderId}`);

      // Clear existing tracking if any
      this.stopTracking(agentId);

      // Set up real-time tracking interval
      const trackingInterval = setInterval(async () => {
        try {
          await this.updateAgentLocation(agentId, orderId);
        } catch (error) {
          console.error(`❌ Location tracking error for agent ${agentId}:`, error.message);
        }
      }, 30000); // Update every 30 seconds

      this.trackingIntervals.set(agentId, trackingInterval);

      return {
        success: true,
        message: 'Location tracking started',
        trackingId: `${agentId}_${orderId}`
      };

    } catch (error) {
      console.error('Start tracking error:', error);
      throw new Error('Failed to start location tracking');
    }
  }

  // Stop tracking an agent's location
  stopTracking(agentId) {
    try {
      const interval = this.trackingIntervals.get(agentId);
      if (interval) {
        clearInterval(interval);
        this.trackingIntervals.delete(agentId);
        console.log(`🛑 Stopped location tracking for agent ${agentId}`);
      }

      return {
        success: true,
        message: 'Location tracking stopped'
      };

    } catch (error) {
      console.error('Stop tracking error:', error);
      throw new Error('Failed to stop location tracking');
    }
  }

  // Update agent location (called by mobile app or GPS device)
  async updateAgentLocation(agentId, location, orderId = null) {
    try {
      const agent = await DeliveryAgent.findById(agentId);
      if (!agent) {
        throw new Error('Agent not found');
      }

      // Validate location data
      if (!location.latitude || !location.longitude) {
        throw new Error('Invalid location data');
      }

      // Update agent's current location
      const locationData = {
        latitude: parseFloat(location.latitude),
        longitude: parseFloat(location.longitude),
        accuracy: location.accuracy || 10,
        timestamp: new Date(),
        address: location.address || await this.reverseGeocode(location.latitude, location.longitude),
        speed: location.speed || 0,
        heading: location.heading || 0
      };

      agent.currentLocation = locationData;
      agent.lastActiveAt = new Date();
      await agent.save();

      // Cache the location
      this.locationCache.set(agentId, locationData);

      // Check geofences and trigger events
      await this.checkGeofences(agentId, locationData);

      // Broadcast location to real-time tracking
      if (global.io && orderId) {
        global.io.to(`order_${orderId}`).emit('agentLocationUpdate', {
          agentId,
          location: locationData,
          estimatedArrival: await this.calculateETA(locationData, orderId)
        });
      }

      // Update order tracking data
      if (orderId) {
        await this.updateOrderTracking(orderId, locationData);
      }

      return {
        success: true,
        location: locationData,
        message: 'Location updated successfully'
      };

    } catch (error) {
      console.error('Update location error:', error);
      throw new Error(`Failed to update location: ${error.message}`);
    }
  }

  // Get current location of an agent
  async getAgentLocation(agentId) {
    try {
      // First check cache
      const cachedLocation = this.locationCache.get(agentId);
      if (cachedLocation && (Date.now() - cachedLocation.timestamp.getTime()) < 60000) {
        return {
          success: true,
          location: cachedLocation,
          source: 'cache'
        };
      }

      // Get from database
      const agent = await DeliveryAgent.findById(agentId).select('currentLocation lastActiveAt');
      if (!agent || !agent.currentLocation) {
        return {
          success: false,
          message: 'Agent location not available'
        };
      }

      return {
        success: true,
        location: agent.currentLocation,
        source: 'database',
        lastUpdate: agent.lastActiveAt
      };

    } catch (error) {
      console.error('Get agent location error:', error);
      throw new Error('Failed to get agent location');
    }
  }

  // Get live tracking data for an order
  async getOrderTracking(orderId) {
    try {
      const order = await Order.findOne({ orderId })
        .populate('assignedAgent', 'name phone currentLocation vehicleNumber')
        .lean();

      if (!order) {
        throw new Error('Order not found');
      }

      if (!order.assignedAgent) {
        return {
          success: false,
          message: 'No agent assigned to this order'
        };
      }

      const agent = order.assignedAgent;
      const agentLocation = await this.getAgentLocation(agent._id);

      if (!agentLocation.success) {
        return {
          success: false,
          message: 'Agent location not available'
        };
      }

      // Calculate distances and ETA
      const pickupDistance = this.calculateDistance(
        agentLocation.location,
        { lat: order.senderDetails.latitude, lng: order.senderDetails.longitude }
      );

      const deliveryDistance = this.calculateDistance(
        agentLocation.location,
        { lat: order.recipientDetails.latitude, lng: order.recipientDetails.longitude }
      );

      const eta = await this.calculateETA(agentLocation.location, orderId);

      return {
        success: true,
        tracking: {
          orderId,
          status: order.status,
          agent: {
            name: agent.name,
            phone: agent.phone,
            vehicleNumber: agent.vehicleNumber,
            location: agentLocation.location
          },
          distances: {
            toPickup: pickupDistance,
            toDelivery: deliveryDistance
          },
          eta,
          route: await this.getOptimalRoute(agentLocation.location, order),
          lastUpdate: agentLocation.location.timestamp
        }
      };

    } catch (error) {
      console.error('Get order tracking error:', error);
      throw new Error('Failed to get order tracking');
    }
  }

  // Calculate ETA based on current location and traffic
  async calculateETA(currentLocation, orderId) {
    try {
      const order = await Order.findOne({ orderId });
      if (!order) return null;

      let destination;
      if (order.status === 'confirmed') {
        // Agent going to pickup
        destination = {
          lat: order.senderDetails.latitude,
          lng: order.senderDetails.longitude
        };
      } else {
        // Agent going to delivery
        destination = {
          lat: order.recipientDetails.latitude,
          lng: order.recipientDetails.longitude
        };
      }

      const distance = this.calculateDistance(currentLocation, destination);
      
      // Simple ETA calculation (in production, use Google Maps API)
      const avgSpeed = 25; // km/h average speed in city
      const etaMinutes = Math.round((distance / avgSpeed) * 60);
      
      const etaTime = new Date();
      etaTime.setMinutes(etaTime.getMinutes() + etaMinutes);

      return {
        estimatedMinutes: etaMinutes,
        estimatedArrival: etaTime,
        distance: distance,
        trafficCondition: 'moderate' // Would be from traffic API
      };

    } catch (error) {
      console.error('Calculate ETA error:', error);
      return null;
    }
  }

  // Get optimal route between points
  async getOptimalRoute(startLocation, order) {
    try {
      // In production, integrate with Google Maps Directions API
      const waypoints = [];
      
      if (order.status === 'confirmed') {
        waypoints.push({
          lat: order.senderDetails.latitude,
          lng: order.senderDetails.longitude,
          type: 'pickup',
          address: order.senderDetails.address
        });
      }

      waypoints.push({
        lat: order.recipientDetails.latitude,
        lng: order.recipientDetails.longitude,
        type: 'delivery',
        address: order.recipientDetails.address
      });

      return {
        start: startLocation,
        waypoints,
        totalDistance: waypoints.reduce((total, point) => {
          return total + this.calculateDistance(startLocation, point);
        }, 0),
        estimatedDuration: 45 // minutes
      };

    } catch (error) {
      console.error('Get optimal route error:', error);
      return null;
    }
  }

  // Set up geofences for pickup/delivery locations
  async setupGeofences(orderId) {
    try {
      const order = await Order.findOne({ orderId });
      if (!order) return;

      const geofences = [
        {
          id: `pickup_${orderId}`,
          center: {
            lat: order.senderDetails.latitude,
            lng: order.senderDetails.longitude
          },
          radius: 100, // meters
          type: 'pickup',
          orderId
        },
        {
          id: `delivery_${orderId}`,
          center: {
            lat: order.recipientDetails.latitude,
            lng: order.recipientDetails.longitude
          },
          radius: 100, // meters
          type: 'delivery',
          orderId
        }
      ];

      geofences.forEach(fence => {
        this.geofences.set(fence.id, fence);
      });

      console.log(`🎯 Set up geofences for order ${orderId}`);

      return {
        success: true,
        geofences: geofences.length
      };

    } catch (error) {
      console.error('Setup geofences error:', error);
      throw new Error('Failed to setup geofences');
    }
  }

  // Check if agent is within any geofences
  async checkGeofences(agentId, location) {
    try {
      for (const [fenceId, fence] of this.geofences) {
        const distance = this.calculateDistance(location, fence.center);
        
        if (distance <= fence.radius / 1000) { // Convert meters to km
          await this.handleGeofenceEntry(agentId, fence, location);
        }
      }
    } catch (error) {
      console.error('Check geofences error:', error);
    }
  }

  // Handle geofence entry events
  async handleGeofenceEntry(agentId, geofence, location) {
    try {
      console.log(`🎯 Agent ${agentId} entered ${geofence.type} geofence for order ${geofence.orderId}`);

      const order = await Order.findOne({ orderId: geofence.orderId });
      if (!order) return;

      // Auto-update order status based on geofence
      if (geofence.type === 'pickup' && order.status === 'confirmed') {
        // Agent reached pickup location
        await this.notifyPickupArrival(order, agentId);
      } else if (geofence.type === 'delivery' && order.status === 'in_transit') {
        // Agent reached delivery location
        await this.notifyDeliveryArrival(order, agentId);
      }

      // Broadcast geofence event
      if (global.io) {
        global.io.to(`order_${geofence.orderId}`).emit('geofenceEntry', {
          type: geofence.type,
          orderId: geofence.orderId,
          agentId,
          location,
          timestamp: new Date()
        });
      }

    } catch (error) {
      console.error('Handle geofence entry error:', error);
    }
  }

  // Notify pickup arrival
  async notifyPickupArrival(order, agentId) {
    try {
      const agent = await DeliveryAgent.findById(agentId);
      
      // Send SMS to sender
      const message = `SwiftShip: Your delivery agent ${agent.name} has arrived for pickup. Order: ${order.orderId}. Please be ready with your package.`;
      
      // You would integrate with notification service here
      console.log(`📱 Pickup arrival notification sent for order ${order.orderId}`);

    } catch (error) {
      console.error('Notify pickup arrival error:', error);
    }
  }

  // Notify delivery arrival
  async notifyDeliveryArrival(order, agentId) {
    try {
      const agent = await DeliveryAgent.findById(agentId);
      
      // Send SMS to recipient
      const message = `SwiftShip: Your delivery agent ${agent.name} has arrived with your package. Order: ${order.orderId}. Please be available to receive.`;
      
      // You would integrate with notification service here
      console.log(`📱 Delivery arrival notification sent for order ${order.orderId}`);

    } catch (error) {
      console.error('Notify delivery arrival error:', error);
    }
  }

  // Update order with tracking data
  async updateOrderTracking(orderId, location) {
    try {
      const order = await Order.findOne({ orderId });
      if (!order) return;

      // Add location to tracking history
      if (!order.trackingHistory) {
        order.trackingHistory = [];
      }

      order.trackingHistory.push({
        location,
        timestamp: new Date(),
        status: order.status
      });

      // Keep only last 50 tracking points
      if (order.trackingHistory.length > 50) {
        order.trackingHistory = order.trackingHistory.slice(-50);
      }

      await order.save();

    } catch (error) {
      console.error('Update order tracking error:', error);
    }
  }

  // Reverse geocode coordinates to address
  async reverseGeocode(lat, lng) {
    try {
      // In production, use Google Maps Geocoding API
      // For now, return a placeholder
      return `Location: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch (error) {
      console.error('Reverse geocode error:', error);
      return 'Unknown location';
    }
  }

  // Calculate distance between two points (Haversine formula)
  calculateDistance(point1, point2) {
    const lat1 = point1.latitude || point1.lat;
    const lon1 = point1.longitude || point1.lng;
    const lat2 = point2.latitude || point2.lat;
    const lon2 = point2.longitude || point2.lng;

    if (!lat1 || !lon1 || !lat2 || !lon2) return 0;

    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  // Get tracking statistics
  getTrackingStats() {
    return {
      activeTracking: this.trackingIntervals.size,
      cachedLocations: this.locationCache.size,
      activeGeofences: this.geofences.size,
      uptime: process.uptime()
    };
  }

  // Clean up resources
  cleanup() {
    // Clear all tracking intervals
    for (const [agentId, interval] of this.trackingIntervals) {
      clearInterval(interval);
    }
    this.trackingIntervals.clear();
    
    // Clear caches
    this.locationCache.clear();
    this.geofences.clear();
    
    console.log('🧹 Location tracking service cleaned up');
  }
}

module.exports = LocationTrackingService;