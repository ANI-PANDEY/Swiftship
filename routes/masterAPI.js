const express = require('express');
const router = express.Router();
const masterOrchestrator = require('../services/masterOrchestrator');
const { authenticateToken } = require('../middleware/auth');

// Complete order workflow endpoint
router.post('/order/complete-workflow', authenticateToken, async (req, res) => {
  try {
    const orderData = req.body;
    const userId = req.user.userId;

    // Validate required fields
    const requiredFields = [
      'senderDetails',
      'recipientDetails', 
      'packageDetails',
      'serviceType'
    ];

    for (const field of requiredFields) {
      if (!orderData[field]) {
        return res.status(400).json({
          success: false,
          message: `${field} is required`
        });
      }
    }

    const result = await masterOrchestrator.processCompleteOrderWorkflow(orderData, userId);
    
    res.json({
      success: true,
      data: result.data,
      message: result.message
    });

  } catch (error) {
    console.error('Complete order workflow error:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Order status update workflow
router.put('/order/:orderId/status-workflow', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, description, location } = req.body;
    
    // Get agent ID from token if available
    let agentId = null;
    if (req.headers.authorization) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        agentId = decoded.userId;
      } catch (error) {
        // Continue without agent ID
      }
    }

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required'
      });
    }

    const result = await masterOrchestrator.processOrderStatusUpdate(
      orderId,
      status,
      description || `Status updated to ${status}`,
      agentId,
      location
    );
    
    res.json({
      success: true,
      data: result.data,
      message: result.message
    });

  } catch (error) {
    console.error('Order status workflow error:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Payment workflow endpoint
router.post('/payment/complete-workflow', authenticateToken, async (req, res) => {
  try {
    const paymentData = req.body;

    // Validate payment data
    const requiredFields = ['razorpay_order_id', 'razorpay_payment_id', 'razorpay_signature', 'orderId'];
    for (const field of requiredFields) {
      if (!paymentData[field]) {
        return res.status(400).json({
          success: false,
          message: `${field} is required`
        });
      }
    }

    const result = await masterOrchestrator.processPaymentWorkflow(paymentData);
    
    res.json({
      success: true,
      data: result.data,
      message: result.message
    });

  } catch (error) {
    console.error('Payment workflow error:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Agent workflow endpoints
router.post('/agent/:agentId/workflow/:action', authenticateToken, async (req, res) => {
  try {
    const { agentId, action } = req.params;
    const data = req.body;

    // Validate agent ID matches token (for security)
    if (req.user.userId !== agentId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized to perform this action'
      });
    }

    const result = await masterOrchestrator.processAgentWorkflow(action, agentId, data);
    
    res.json({
      success: true,
      data: result.data || {},
      message: result.message
    });

  } catch (error) {
    console.error('Agent workflow error:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Real-time location update for agents
router.post('/agent/:agentId/location', authenticateToken, async (req, res) => {
  try {
    const { agentId } = req.params;
    const { location, orderId } = req.body;

    // Validate agent ID matches token
    if (req.user.userId !== agentId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized to update location'
      });
    }

    if (!location || !location.latitude || !location.longitude) {
      return res.status(400).json({
        success: false,
        message: 'Valid location coordinates are required'
      });
    }

    const result = await masterOrchestrator.processAgentWorkflow('location_update', agentId, {
      location,
      orderId
    });
    
    res.json({
      success: true,
      message: 'Location updated successfully',
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Location update error:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Get live order tracking
router.get('/order/:orderId/live-tracking', async (req, res) => {
  try {
    const { orderId } = req.params;

    const result = await masterOrchestrator.locationService.getOrderTracking(orderId);
    
    if (!result.success) {
      return res.status(404).json({
        success: false,
        message: result.message
      });
    }

    res.json({
      success: true,
      data: result.tracking
    });

  } catch (error) {
    console.error('Live tracking error:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// System health check
router.get('/health', async (req, res) => {
  try {
    const healthResult = await masterOrchestrator.healthCheck();
    const systemStats = masterOrchestrator.getSystemStats();

    res.json({
      success: true,
      health: healthResult,
      stats: systemStats,
      timestamp: new Date()
    });

  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({
      success: false,
      message: 'Health check failed',
      error: error.message
    });
  }
});

// System statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    // Only allow admin access
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    const stats = masterOrchestrator.getSystemStats();
    
    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('System stats error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Manual scheduler trigger (for testing/admin)
router.post('/scheduler/trigger/:taskName', authenticateToken, async (req, res) => {
  try {
    // Only allow admin access
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    const { taskName } = req.params;
    const result = await masterOrchestrator.schedulerService.triggerTask(taskName);
    
    res.json({
      success: result.success,
      message: result.message
    });

  } catch (error) {
    console.error('Manual scheduler trigger error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get comprehensive order details with all related data
router.get('/order/:orderId/comprehensive', async (req, res) => {
  try {
    const { orderId } = req.params;
    
    // Get user ID from token if available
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

    // Get order details
    const orderResult = await masterOrchestrator.orderService.getOrderDetails(orderId, userId);
    if (!orderResult.success) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const order = orderResult.order;
    let comprehensiveData = { order };

    // Get live tracking if agent is assigned
    if (order.assignedAgent) {
      try {
        const trackingResult = await masterOrchestrator.locationService.getOrderTracking(orderId);
        if (trackingResult.success) {
          comprehensiveData.liveTracking = trackingResult.tracking;
        }
      } catch (error) {
        console.error('Failed to get live tracking:', error.message);
      }
    }

    // Get payment details if available
    if (order.paymentId) {
      try {
        const paymentResult = await masterOrchestrator.paymentService.getPaymentHistory(
          order.userId, 1, 1
        );
        if (paymentResult.success && paymentResult.payments.length > 0) {
          comprehensiveData.payment = paymentResult.payments.find(p => p.orderId === orderId);
        }
      } catch (error) {
        console.error('Failed to get payment details:', error.message);
      }
    }

    res.json({
      success: true,
      data: comprehensiveData
    });

  } catch (error) {
    console.error('Comprehensive order details error:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Bulk operations endpoint
router.post('/bulk/:operation', authenticateToken, async (req, res) => {
  try {
    // Only allow admin access
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    const { operation } = req.params;
    const { data } = req.body;

    let results = [];

    switch (operation) {
      case 'assign-agents':
        // Bulk assign agents to orders
        for (const item of data) {
          try {
            const result = await masterOrchestrator.agentService.assignOrderToAgent(
              item.orderId,
              item.agentId,
              item.priority || 'normal'
            );
            results.push({ orderId: item.orderId, success: result.success });
          } catch (error) {
            results.push({ orderId: item.orderId, success: false, error: error.message });
          }
        }
        break;

      case 'update-statuses':
        // Bulk update order statuses
        for (const item of data) {
          try {
            const result = await masterOrchestrator.processOrderStatusUpdate(
              item.orderId,
              item.status,
              item.description
            );
            results.push({ orderId: item.orderId, success: result.success });
          } catch (error) {
            results.push({ orderId: item.orderId, success: false, error: error.message });
          }
        }
        break;

      default:
        return res.status(400).json({
          success: false,
          message: `Unknown bulk operation: ${operation}`
        });
    }

    res.json({
      success: true,
      data: {
        operation,
        results,
        total: data.length,
        successful: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length
      }
    });

  } catch (error) {
    console.error('Bulk operation error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Emergency endpoints
router.post('/emergency/stop-all-tracking', authenticateToken, async (req, res) => {
  try {
    // Only allow admin access
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    masterOrchestrator.locationService.cleanup();
    
    res.json({
      success: true,
      message: 'All location tracking stopped'
    });

  } catch (error) {
    console.error('Emergency stop tracking error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.post('/emergency/restart-scheduler', authenticateToken, async (req, res) => {
  try {
    // Only allow admin access
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }

    masterOrchestrator.schedulerService.stop();
    masterOrchestrator.schedulerService.start();
    
    res.json({
      success: true,
      message: 'Scheduler restarted successfully'
    });

  } catch (error) {
    console.error('Emergency restart scheduler error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;