const cron = require('node-cron');
const Order = require('../models/Order');
const DeliveryAgent = require('../models/DeliveryAgent');
const User = require('../models/User');
const NotificationService = require('./enhancedNotificationService');
const AgentService = require('./agentService');
const UserService = require('./userService');

class SchedulerService {
  constructor() {
    this.notificationService = new NotificationService();
    this.agentService = new AgentService();
    this.userService = new UserService();
    this.isRunning = false;
  }

  // Start all scheduled jobs
  start() {
    if (this.isRunning) {
      console.log('Scheduler already running');
      return;
    }

    console.log('🕐 Starting SwiftShip Scheduler Service...');
    
    // Auto-assign orders to agents (every 2 minutes)
    this.scheduleOrderAssignment();
    
    // Send delivery reminders (every 15 minutes)
    this.scheduleDeliveryReminders();
    
    // Update order statuses based on time (every 5 minutes)
    this.scheduleStatusUpdates();
    
    // Send daily reports (daily at 9 AM)
    this.scheduleDailyReports();
    
    // Clean up expired orders (daily at 2 AM)
    this.scheduleCleanupTasks();
    
    // Update agent availability (every 10 minutes)
    this.scheduleAgentAvailabilityUpdate();
    
    // Send promotional notifications (weekly)
    this.schedulePromotionalNotifications();
    
    // Update user loyalty tiers (daily at 1 AM)
    this.scheduleLoyaltyUpdates();

    this.isRunning = true;
    console.log('✅ All scheduled jobs started successfully');
  }

  // Stop all scheduled jobs
  stop() {
    cron.getTasks().forEach(task => task.stop());
    this.isRunning = false;
    console.log('🛑 Scheduler service stopped');
  }

  // Auto-assign pending orders to available agents
  scheduleOrderAssignment() {
    cron.schedule('*/2 * * * *', async () => {
      try {
        console.log('🔄 Running auto order assignment...');
        
        const pendingOrders = await Order.find({
          status: 'pending',
          assignedAgent: null,
          createdAt: { $gte: new Date(Date.now() - 30 * 60 * 1000) } // Last 30 minutes
        }).limit(20);

        for (const order of pendingOrders) {
          try {
            // Find available agents near pickup location
            const availableAgents = await this.agentService.getAvailableAgents(
              order.senderDetails,
              order.serviceType
            );

            if (availableAgents.success && availableAgents.agents.length > 0) {
              const bestAgent = availableAgents.agents[0];
              
              await this.agentService.assignOrderToAgent(
                order.orderId,
                bestAgent._id,
                order.serviceType === 'urgent' ? 'high' : 'normal'
              );

              console.log(`✅ Auto-assigned order ${order.orderId} to agent ${bestAgent.name}`);
            }
          } catch (error) {
            console.error(`❌ Failed to auto-assign order ${order.orderId}:`, error.message);
          }
        }

      } catch (error) {
        console.error('❌ Order assignment scheduler error:', error);
      }
    });
  }

  // Send delivery reminders and updates
  scheduleDeliveryReminders() {
    cron.schedule('*/15 * * * *', async () => {
      try {
        console.log('📱 Sending delivery reminders...');

        // Find orders that need reminders
        const ordersNeedingReminders = await Order.find({
          status: { $in: ['confirmed', 'picked_up', 'in_transit'] },
          estimatedDelivery: { 
            $lte: new Date(Date.now() + 2 * 60 * 60 * 1000), // Within 2 hours
            $gte: new Date() // Not overdue
          },
          lastReminderSent: { 
            $lt: new Date(Date.now() - 60 * 60 * 1000) // Last reminder > 1 hour ago
          }
        }).populate('assignedAgent', 'name phone');

        for (const order of ordersNeedingReminders) {
          try {
            let reminderMessage = '';
            
            switch (order.status) {
              case 'confirmed':
                reminderMessage = `Your SwiftShip order ${order.orderId} will be picked up soon. Agent ${order.assignedAgent?.name} will contact you shortly.`;
                break;
              case 'picked_up':
                reminderMessage = `Your package ${order.orderId} is on the way! Expected delivery: ${new Date(order.estimatedDelivery).toLocaleString('en-IN')}`;
                break;
              case 'in_transit':
                reminderMessage = `Your package ${order.orderId} is in transit and will be delivered soon. Track: ${process.env.FRONTEND_URL}/track/${order.orderId}`;
                break;
            }

            await this.notificationService.sendSMS(order.senderDetails.phone, reminderMessage);
            
            // Update last reminder sent time
            order.lastReminderSent = new Date();
            await order.save();

            console.log(`📨 Sent reminder for order ${order.orderId}`);

          } catch (error) {
            console.error(`❌ Failed to send reminder for order ${order.orderId}:`, error.message);
          }
        }

      } catch (error) {
        console.error('❌ Delivery reminder scheduler error:', error);
      }
    });
  }

  // Auto-update order statuses based on time and conditions
  scheduleStatusUpdates() {
    cron.schedule('*/5 * * * *', async () => {
      try {
        console.log('🔄 Checking for status updates...');

        // Mark overdue orders
        const overdueOrders = await Order.find({
          status: { $in: ['confirmed', 'picked_up', 'in_transit', 'out_for_delivery'] },
          estimatedDelivery: { $lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } // 24 hours overdue
        });

        for (const order of overdueOrders) {
          try {
            order.status = 'delayed';
            order.statusHistory.push({
              status: 'delayed',
              timestamp: new Date(),
              description: 'Order marked as delayed due to extended delivery time',
              isSystemGenerated: true
            });

            await order.save();

            // Notify customer about delay
            await this.notificationService.sendSMS(
              order.senderDetails.phone,
              `SwiftShip: Your order ${order.orderId} is delayed. Our team is working to resolve this. You'll receive updates soon.`
            );

            console.log(`⚠️ Marked order ${order.orderId} as delayed`);

          } catch (error) {
            console.error(`❌ Failed to update overdue order ${order.orderId}:`, error.message);
          }
        }

        // Auto-confirm delivered orders after 24 hours
        const deliveredOrders = await Order.find({
          status: 'delivered',
          deliveredAt: { $lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          isConfirmed: { $ne: true }
        });

        for (const order of deliveredOrders) {
          order.isConfirmed = true;
          order.confirmedAt = new Date();
          await order.save();
          console.log(`✅ Auto-confirmed delivery for order ${order.orderId}`);
        }

      } catch (error) {
        console.error('❌ Status update scheduler error:', error);
      }
    });
  }

  // Send daily reports to admins and agents
  scheduleDailyReports() {
    cron.schedule('0 9 * * *', async () => {
      try {
        console.log('📊 Generating daily reports...');

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        // Generate order statistics
        const orderStats = await Order.aggregate([
          {
            $match: {
              createdAt: { $gte: today, $lt: tomorrow }
            }
          },
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
              totalRevenue: { $sum: '$pricing.total' }
            }
          }
        ]);

        // Generate agent performance
        const agentStats = await Order.aggregate([
          {
            $match: {
              deliveredAt: { $gte: today, $lt: tomorrow },
              status: 'delivered'
            }
          },
          {
            $group: {
              _id: '$assignedAgent',
              deliveries: { $sum: 1 },
              revenue: { $sum: '$agentEarning' }
            }
          },
          {
            $lookup: {
              from: 'deliveryagents',
              localField: '_id',
              foreignField: '_id',
              as: 'agent'
            }
          }
        ]);

        // Send reports to admin (you can implement email sending here)
        console.log('📈 Daily Report Generated:', {
          date: today.toDateString(),
          orderStats,
          topAgents: agentStats.slice(0, 5)
        });

      } catch (error) {
        console.error('❌ Daily report scheduler error:', error);
      }
    });
  }

  // Clean up expired and old data
  scheduleCleanupTasks() {
    cron.schedule('0 2 * * *', async () => {
      try {
        console.log('🧹 Running cleanup tasks...');

        // Remove old cancelled orders (older than 30 days)
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        
        const deletedOrders = await Order.deleteMany({
          status: 'cancelled',
          createdAt: { $lt: thirtyDaysAgo }
        });

        console.log(`🗑️ Cleaned up ${deletedOrders.deletedCount} old cancelled orders`);

        // Clean up inactive agent sessions
        await DeliveryAgent.updateMany(
          {
            lastActiveAt: { $lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
            status: 'available'
          },
          {
            $set: { status: 'offline' }
          }
        );

        console.log('✅ Cleanup tasks completed');

      } catch (error) {
        console.error('❌ Cleanup scheduler error:', error);
      }
    });
  }

  // Update agent availability based on activity
  scheduleAgentAvailabilityUpdate() {
    cron.schedule('*/10 * * * *', async () => {
      try {
        console.log('👨‍🚚 Updating agent availability...');

        // Mark agents as offline if inactive for more than 2 hours
        const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
        
        const updatedAgents = await DeliveryAgent.updateMany(
          {
            lastActiveAt: { $lt: twoHoursAgo },
            status: { $in: ['available', 'busy'] }
          },
          {
            $set: { 
              status: 'offline',
              lastStatusUpdate: new Date()
            }
          }
        );

        if (updatedAgents.modifiedCount > 0) {
          console.log(`📴 Marked ${updatedAgents.modifiedCount} agents as offline due to inactivity`);
        }

        // Auto-assign available agents to pending orders in their area
        const availableAgents = await DeliveryAgent.find({
          status: 'available',
          currentOrders: { $size: 0 }
        });

        for (const agent of availableAgents) {
          const nearbyOrders = await Order.find({
            status: 'pending',
            assignedAgent: null,
            'senderDetails.city': { $in: agent.serviceAreas.map(area => area.city) }
          }).limit(1);

          if (nearbyOrders.length > 0) {
            try {
              await this.agentService.assignOrderToAgent(
                nearbyOrders[0].orderId,
                agent._id
              );
              console.log(`🎯 Auto-assigned order ${nearbyOrders[0].orderId} to available agent ${agent.name}`);
            } catch (error) {
              console.error(`❌ Failed to auto-assign to agent ${agent.name}:`, error.message);
            }
          }
        }

      } catch (error) {
        console.error('❌ Agent availability scheduler error:', error);
      }
    });
  }

  // Send promotional notifications
  schedulePromotionalNotifications() {
    cron.schedule('0 10 * * 1', async () => { // Every Monday at 10 AM
      try {
        console.log('🎉 Sending promotional notifications...');

        // Find users who haven't ordered in the last 7 days
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        
        const inactiveUsers = await User.find({
          lastOrderAt: { $lt: sevenDaysAgo },
          'preferences.notifications.promotional': true
        }).limit(100);

        for (const user of inactiveUsers) {
          try {
            const promoMessage = `Hi ${user.name}! 🚚 Get 20% off your next SwiftShip delivery. Use code COMEBACK20. Book now: ${process.env.FRONTEND_URL}`;
            
            await this.notificationService.sendSMS(user.phone, promoMessage);
            console.log(`📢 Sent promo to ${user.name}`);

          } catch (error) {
            console.error(`❌ Failed to send promo to ${user.name}:`, error.message);
          }
        }

      } catch (error) {
        console.error('❌ Promotional notification scheduler error:', error);
      }
    });
  }

  // Update user loyalty tiers
  scheduleLoyaltyUpdates() {
    cron.schedule('0 1 * * *', async () => { // Daily at 1 AM
      try {
        console.log('🏆 Updating user loyalty tiers...');

        const users = await User.find({}).limit(500);

        for (const user of users) {
          try {
            await this.userService.updateUserLoyalty(user._id);
          } catch (error) {
            console.error(`❌ Failed to update loyalty for user ${user._id}:`, error.message);
          }
        }

        console.log('✅ Loyalty tier updates completed');

      } catch (error) {
        console.error('❌ Loyalty update scheduler error:', error);
      }
    });
  }

  // Get scheduler status
  getStatus() {
    const tasks = cron.getTasks();
    return {
      isRunning: this.isRunning,
      totalTasks: tasks.size,
      tasks: Array.from(tasks.keys()).map(key => ({
        name: key,
        running: tasks.get(key).running
      }))
    };
  }

  // Manual trigger for testing
  async triggerTask(taskName) {
    try {
      switch (taskName) {
        case 'orderAssignment':
          await this.scheduleOrderAssignment();
          break;
        case 'deliveryReminders':
          await this.scheduleDeliveryReminders();
          break;
        case 'statusUpdates':
          await this.scheduleStatusUpdates();
          break;
        case 'dailyReports':
          await this.scheduleDailyReports();
          break;
        case 'cleanup':
          await this.scheduleCleanupTasks();
          break;
        default:
          throw new Error(`Unknown task: ${taskName}`);
      }
      return { success: true, message: `Task ${taskName} executed successfully` };
    } catch (error) {
      console.error(`❌ Manual task execution error:`, error);
      return { success: false, message: error.message };
    }
  }
}

module.exports = SchedulerService;