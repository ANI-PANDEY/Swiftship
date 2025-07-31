const nodemailer = require('nodemailer');
const twilio = require('twilio');
const Notification = require('../models/Notification');
const User = require('../models/User');

class EnhancedNotificationService {
  constructor() {
    // Email configuration
    this.emailTransporter = nodemailer.createTransporter({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: process.env.EMAIL_PORT || 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    // SMS configuration (Twilio)
    this.smsClient = process.env.TWILIO_ACCOUNT_SID ? 
      twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN) : null;

    // WhatsApp configuration
    this.whatsappEnabled = process.env.WHATSAPP_API_KEY ? true : false;

    // Push notification configuration
    this.pushEnabled = process.env.FCM_SERVER_KEY ? true : false;

    // Notification templates
    this.templates = {
      orderConfirmation: {
        email: {
          subject: 'Order Confirmed - SwiftShip #{orderId}',
          template: 'order-confirmation'
        },
        sms: 'SwiftShip: Order #{orderId} confirmed! Track: {trackingUrl}',
        whatsapp: '✅ Order #{orderId} confirmed!\n\n📦 From: {senderCity}\n📍 To: {recipientCity}\n🚚 Service: {serviceType}\n💰 Amount: ₹{amount}\n\nTrack: {trackingUrl}'
      },
      statusUpdate: {
        email: {
          subject: 'Order Update - SwiftShip #{orderId}',
          template: 'status-update'
        },
        sms: 'SwiftShip: Order #{orderId} - {status}. {description}',
        whatsapp: '📦 Order #{orderId} Update\n\n🔄 Status: {status}\n📝 {description}\n⏰ {timestamp}\n\nTrack: {trackingUrl}'
      },
      delivery: {
        email: {
          subject: 'Package Delivered - SwiftShip #{orderId}',
          template: 'delivery-confirmation'
        },
        sms: 'SwiftShip: Package #{orderId} delivered successfully! Thank you for choosing us.',
        whatsapp: '🎉 Package Delivered!\n\nOrder #{orderId} has been delivered successfully.\n\n📅 Delivered on: {deliveryTime}\n👤 Received by: {receivedBy}\n\nThank you for choosing SwiftShip! 🚚'
      },
      agentAssignment: {
        sms: 'SwiftShip: Agent {agentName} ({agentPhone}) assigned for order #{orderId}. They will contact you soon.',
        whatsapp: '👨‍🚚 Delivery Agent Assigned\n\nOrder #{orderId}\n\n👤 Agent: {agentName}\n📞 Phone: {agentPhone}\n🚗 Vehicle: {vehicleNumber}\n\nYour agent will contact you shortly for pickup/delivery.'
      }
    };
  }

  // Send order confirmation notifications
  async sendOrderConfirmation(order) {
    try {
      const user = await User.findById(order.userId);
      if (!user) return;

      const templateData = {
        orderId: order.orderId,
        senderCity: order.senderDetails.city,
        recipientCity: order.recipientDetails.city,
        serviceType: order.serviceType,
        amount: order.pricing.total,
        trackingUrl: `${process.env.FRONTEND_URL}/track/${order.orderId}`,
        customerName: user.name
      };

      // Send email
      await this.sendEmail(
        user.email,
        this.templates.orderConfirmation.email.subject.replace('{orderId}', order.orderId),
        this.templates.orderConfirmation.email.template,
        templateData
      );

      // Send SMS
      await this.sendSMS(
        order.senderDetails.phone,
        this.replaceTemplate(this.templates.orderConfirmation.sms, templateData)
      );

      // Send WhatsApp if enabled
      if (this.whatsappEnabled) {
        await this.sendWhatsApp(
          order.senderDetails.phone,
          this.replaceTemplate(this.templates.orderConfirmation.whatsapp, templateData)
        );
      }

      // Save notification record
      await this.saveNotification({
        userId: order.userId,
        orderId: order.orderId,
        type: 'order_confirmation',
        channels: ['email', 'sms', 'whatsapp'],
        status: 'sent'
      });

      return { success: true };

    } catch (error) {
      console.error('Order confirmation notification error:', error);
      return { success: false, error: error.message };
    }
  }

  // Send status update notifications
  async sendStatusUpdate(order, newStatus, description) {
    try {
      const user = await User.findById(order.userId);
      if (!user) return;

      const templateData = {
        orderId: order.orderId,
        status: this.getStatusDisplayName(newStatus),
        description,
        timestamp: new Date().toLocaleString('en-IN'),
        trackingUrl: `${process.env.FRONTEND_URL}/track/${order.orderId}`,
        customerName: user.name
      };

      // Send email for major status changes
      if (['picked_up', 'in_transit', 'out_for_delivery', 'delivered'].includes(newStatus)) {
        await this.sendEmail(
          user.email,
          this.templates.statusUpdate.email.subject.replace('{orderId}', order.orderId),
          this.templates.statusUpdate.email.template,
          templateData
        );
      }

      // Send SMS for all status updates
      await this.sendSMS(
        order.senderDetails.phone,
        this.replaceTemplate(this.templates.statusUpdate.sms, templateData)
      );

      // Send WhatsApp for important updates
      if (this.whatsappEnabled && ['picked_up', 'out_for_delivery', 'delivered'].includes(newStatus)) {
        await this.sendWhatsApp(
          order.senderDetails.phone,
          this.replaceTemplate(this.templates.statusUpdate.whatsapp, templateData)
        );
      }

      // Send push notification
      if (this.pushEnabled) {
        await this.sendPushNotification(user._id, {
          title: `Order ${order.orderId} Update`,
          body: description,
          data: { orderId: order.orderId, status: newStatus }
        });
      }

      // Save notification record
      await this.saveNotification({
        userId: order.userId,
        orderId: order.orderId,
        type: 'status_update',
        status: newStatus,
        channels: ['email', 'sms', 'whatsapp', 'push'],
        status: 'sent'
      });

      return { success: true };

    } catch (error) {
      console.error('Status update notification error:', error);
      return { success: false, error: error.message };
    }
  }

  // Send agent assignment notification
  async sendAgentAssignment(agent, order) {
    try {
      const templateData = {
        orderId: order.orderId,
        agentName: agent.name,
        agentPhone: agent.phone,
        vehicleNumber: agent.vehicleNumber || 'N/A'
      };

      // Notify customer
      await this.sendSMS(
        order.senderDetails.phone,
        this.replaceTemplate(this.templates.agentAssignment.sms, templateData)
      );

      if (this.whatsappEnabled) {
        await this.sendWhatsApp(
          order.senderDetails.phone,
          this.replaceTemplate(this.templates.agentAssignment.whatsapp, templateData)
        );
      }

      // Notify agent
      await this.sendSMS(
        agent.phone,
        `SwiftShip: New order ${order.orderId} assigned. Pickup: ${order.senderDetails.address}, ${order.senderDetails.city}. Contact: ${order.senderDetails.phone}`
      );

      return { success: true };

    } catch (error) {
      console.error('Agent assignment notification error:', error);
      return { success: false, error: error.message };
    }
  }

  // Send cancellation notification
  async sendCancellationNotification(order, reason) {
    try {
      const user = await User.findById(order.userId);
      if (!user) return;

      // Notify customer
      await this.sendEmail(
        user.email,
        `Order Cancelled - SwiftShip ${order.orderId}`,
        'order-cancellation',
        {
          orderId: order.orderId,
          reason,
          customerName: user.name,
          refundInfo: order.paymentStatus === 'paid' ? 'Refund will be processed within 3-5 business days.' : ''
        }
      );

      await this.sendSMS(
        order.senderDetails.phone,
        `SwiftShip: Order ${order.orderId} cancelled. ${order.paymentStatus === 'paid' ? 'Refund will be processed within 3-5 days.' : ''}`
      );

      // Notify assigned agent if any
      if (order.assignedAgent) {
        await this.sendSMS(
          order.assignedAgent.phone,
          `SwiftShip: Order ${order.orderId} has been cancelled. Please update your schedule.`
        );
      }

      return { success: true };

    } catch (error) {
      console.error('Cancellation notification error:', error);
      return { success: false, error: error.message };
    }
  }

  // Core notification methods
  async sendEmail(to, subject, template, data) {
    try {
      if (!this.emailTransporter) {
        console.log('Email not configured');
        return;
      }

      const htmlContent = await this.renderEmailTemplate(template, data);

      await this.emailTransporter.sendMail({
        from: `"SwiftShip Couriers" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html: htmlContent
      });

      console.log(`Email sent to ${to}`);

    } catch (error) {
      console.error('Email sending error:', error);
      throw error;
    }
  }

  async sendSMS(to, message) {
    try {
      if (!this.smsClient) {
        console.log(`SMS (would send to ${to}): ${message}`);
        return;
      }

      await this.smsClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: `+91${to}`
      });

      console.log(`SMS sent to ${to}`);

    } catch (error) {
      console.error('SMS sending error:', error);
      throw error;
    }
  }

  async sendSMSNotification(phone, message) {
    return this.sendSMS(phone, message);
  }

  async sendWhatsApp(to, message) {
    try {
      if (!this.whatsappEnabled) {
        console.log(`WhatsApp (would send to ${to}): ${message}`);
        return;
      }

      // Implement WhatsApp Business API integration
      console.log(`WhatsApp sent to ${to}: ${message}`);

    } catch (error) {
      console.error('WhatsApp sending error:', error);
      throw error;
    }
  }

  async sendPushNotification(userId, notification) {
    try {
      if (!this.pushEnabled) {
        console.log(`Push notification (would send to ${userId}):`, notification);
        return;
      }

      // Implement Firebase Cloud Messaging
      console.log(`Push notification sent to ${userId}:`, notification);

    } catch (error) {
      console.error('Push notification error:', error);
      throw error;
    }
  }

  // Utility methods
  replaceTemplate(template, data) {
    let result = template;
    Object.keys(data).forEach(key => {
      result = result.replace(new RegExp(`{${key}}`, 'g'), data[key]);
    });
    return result;
  }

  getStatusDisplayName(status) {
    const displayNames = {
      'pending': 'Order Received',
      'confirmed': 'Order Confirmed',
      'picked_up': 'Package Picked Up',
      'in_transit': 'In Transit',
      'out_for_delivery': 'Out for Delivery',
      'delivered': 'Delivered',
      'cancelled': 'Cancelled',
      'failed': 'Delivery Failed'
    };
    return displayNames[status] || status;
  }

  async renderEmailTemplate(template, data) {
    // Simple HTML template rendering
    const templates = {
      'order-confirmation': `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Order Confirmed!</h2>
          <p>Dear ${data.customerName},</p>
          <p>Your order <strong>${data.orderId}</strong> has been confirmed.</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3>Order Details:</h3>
            <p><strong>From:</strong> ${data.senderCity}</p>
            <p><strong>To:</strong> ${data.recipientCity}</p>
            <p><strong>Service:</strong> ${data.serviceType}</p>
            <p><strong>Amount:</strong> ₹${data.amount}</p>
          </div>
          <p><a href="${data.trackingUrl}" style="background: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Track Your Order</a></p>
          <p>Thank you for choosing SwiftShip!</p>
        </div>
      `,
      'status-update': `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Order Update</h2>
          <p>Dear ${data.customerName},</p>
          <p>Your order <strong>${data.orderId}</strong> status has been updated.</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3>Status: ${data.status}</h3>
            <p>${data.description}</p>
            <p><small>Updated on: ${data.timestamp}</small></p>
          </div>
          <p><a href="${data.trackingUrl}" style="background: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Track Your Order</a></p>
        </div>
      `
    };

    return templates[template] || `<p>${data.message || 'Notification from SwiftShip'}</p>`;
  }

  async saveNotification(notificationData) {
    try {
      const notification = new Notification({
        ...notificationData,
        timestamp: new Date()
      });
      await notification.save();
    } catch (error) {
      console.error('Error saving notification:', error);
    }
  }
}

module.exports = EnhancedNotificationService;