const express = require("express")
const { body, validationResult, query } = require("express-validator")
const Order = require("../models/Order")
const User = require("../models/User")
const { calculatePricing } = require("../services/pricingService")
const { sendNotification } = require("../services/notificationService")
const router = express.Router()

// Create new order
router.post(
  "/",
  [
    body("sender.name").notEmpty().withMessage("Sender name is required"),
    body("sender.email").isEmail().withMessage("Valid sender email is required"),
    body("sender.phone").isMobilePhone("en-IN").withMessage("Valid sender phone is required"),
    body("sender.address.street").notEmpty().withMessage("Sender street address is required"),
    body("sender.address.city").notEmpty().withMessage("Sender city is required"),
    body("sender.address.state").notEmpty().withMessage("Sender state is required"),
    body("sender.address.zipCode").notEmpty().withMessage("Sender zip code is required"),

    body("recipient.name").notEmpty().withMessage("Recipient name is required"),
    body("recipient.phone").isMobilePhone("en-IN").withMessage("Valid recipient phone is required"),
    body("recipient.address.street").notEmpty().withMessage("Recipient street address is required"),
    body("recipient.address.city").notEmpty().withMessage("Recipient city is required"),
    body("recipient.address.state").notEmpty().withMessage("Recipient state is required"),
    body("recipient.address.zipCode").notEmpty().withMessage("Recipient zip code is required"),

    body("package.description").notEmpty().withMessage("Package description is required"),
    body("package.weight").isFloat({ min: 0.1 }).withMessage("Package weight must be at least 0.1 kg"),
    body("delivery.type").isIn(["standard", "express", "same_day", "urgent"]).withMessage("Invalid delivery type"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        })
      }

      const orderData = req.body
      orderData.customerId = req.user.userId

      // Calculate pricing
      const pricing = await calculatePricing(orderData)
      orderData.pricing = pricing

      // Set estimated delivery date
      const estimatedDate = new Date()
      switch (orderData.delivery.type) {
        case "urgent":
          estimatedDate.setHours(estimatedDate.getHours() + 2)
          break
        case "same_day":
          estimatedDate.setHours(estimatedDate.getHours() + 6)
          break
        case "express":
          estimatedDate.setDate(estimatedDate.getDate() + 1)
          break
        default: // standard
          estimatedDate.setDate(estimatedDate.getDate() + 3)
      }
      orderData.delivery.estimatedDate = estimatedDate
      orderData.tracking = {
        estimatedDelivery: estimatedDate,
        timeline: [
          {
            status: "pending",
            title: "Order Placed",
            description: "Your order has been placed and is being processed",
            timestamp: new Date(),
            location: orderData.sender.address.city,
          },
        ],
      }

      // Create order
      const order = new Order(orderData)
      await order.save()

      // Update user stats
      await User.findByIdAndUpdate(req.user.userId, {
        $inc: {
          "stats.totalOrders": 1,
          "stats.totalSpent": pricing.total,
        },
      })

      // Send confirmation notification
      await sendNotification({
        userId: req.user.userId,
        type: "order_update",
        title: "Order Confirmed",
        message: `Your order ${order.orderId} has been confirmed and will be picked up soon.`,
        data: {
          orderId: order.orderId,
          trackingId: order.orderId,
        },
      })

      // Emit real-time update
      const io = req.app.get("io")
      io.to(`user-${req.user.userId}`).emit("order-created", {
        orderId: order.orderId,
        status: order.status,
      })

      // Populate the order with full details for response
      const populatedOrder = await Order.findById(order._id)
        .populate('customerId', 'name email phone')
        .lean()

      res.status(201).json({
        success: true,
        message: "Order created successfully",
        data: { 
          order: populatedOrder,
          trackingUrl: `${process.env.FRONTEND_URL}/track/${order.orderId}`,
          estimatedDelivery: estimatedDate,
          orderSummary: {
            orderId: order.orderId,
            status: order.status,
            totalAmount: pricing.total,
            serviceType: orderData.delivery.type,
            estimatedDelivery: estimatedDate,
            trackingId: order.orderId
          }
        },
      })
    } catch (error) {
      console.error("Create order error:", error)
      res.status(500).json({
        success: false,
        message: "Failed to create order",
        error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
      })
    }
  },
)

// Get user orders
router.get(
  "/",
  [
    query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
    query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100"),
    query("status")
      .optional()
      .isIn(["pending", "confirmed", "picked_up", "in_transit", "out_for_delivery", "delivered", "cancelled"])
      .withMessage("Invalid status"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        })
      }

      const page = Number.parseInt(req.query.page) || 1
      const limit = Number.parseInt(req.query.limit) || 10
      const skip = (page - 1) * limit

      // Build query
      const query = { customerId: req.user.userId }
      if (req.query.status) {
        query.status = req.query.status
      }

      // Get orders with pagination
      const orders = await Order.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("assignedAgent", "firstName lastName phone")

      const total = await Order.countDocuments(query)

      res.json({
        success: true,
        data: {
          orders,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
        },
      })
    } catch (error) {
      console.error("Get orders error:", error)
      res.status(500).json({
        success: false,
        message: "Failed to get orders",
        error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
      })
    }
  },
)

// Get specific order with comprehensive details
router.get("/:orderId", async (req, res) => {
  try {
    const order = await Order.findOne({
      $or: [{ orderId: req.params.orderId }, { _id: req.params.orderId }],
      customerId: req.user.userId,
    })
    .populate("customerId", "name email phone")
    .populate("assignedAgent", "firstName lastName phone vehicleNumber")
    .lean()

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      })
    }

    // Calculate additional details
    const currentTime = new Date()
    const isDelivered = order.status === 'delivered'
    const isInProgress = ['confirmed', 'picked_up', 'in_transit', 'out_for_delivery'].includes(order.status)
    
    // Prepare comprehensive response
    const orderDetails = {
      ...order,
      orderSummary: {
        orderId: order.orderId,
        status: order.status,
        statusText: getStatusText(order.status),
        totalAmount: order.pricing?.total || 0,
        serviceType: order.delivery?.type || 'standard',
        estimatedDelivery: order.delivery?.estimatedDate || order.tracking?.estimatedDelivery,
        trackingId: order.orderId,
        isDelivered,
        isInProgress,
        canCancel: ['pending', 'confirmed'].includes(order.status),
        timeRemaining: isInProgress ? calculateTimeRemaining(order.delivery?.estimatedDate) : null
      },
      trackingUrl: `${process.env.FRONTEND_URL}/track/${order.orderId}`,
      customerSupport: {
        phone: "+91-8000-123-456",
        email: "support@swiftship.com",
        whatsapp: "+91-8000-123-456"
      }
    }

    res.json({
      success: true,
      data: { order: orderDetails },
      message: "Order details retrieved successfully"
    })
  } catch (error) {
    console.error("Get order error:", error)
    res.status(500).json({
      success: false,
      message: "Failed to get order",
      error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
    })
  }
})

// Helper function to get status text
function getStatusText(status) {
  const statusMap = {
    'pending': 'Order Placed',
    'confirmed': 'Order Confirmed',
    'picked_up': 'Package Picked Up',
    'in_transit': 'In Transit',
    'out_for_delivery': 'Out for Delivery',
    'delivered': 'Delivered',
    'cancelled': 'Cancelled',
    'failed': 'Delivery Failed'
  }
  return statusMap[status] || status
}

// Helper function to calculate time remaining
function calculateTimeRemaining(estimatedDate) {
  if (!estimatedDate) return null
  
  const now = new Date()
  const estimated = new Date(estimatedDate)
  const diffMs = estimated.getTime() - now.getTime()
  
  if (diffMs <= 0) return 'Overdue'
  
  const hours = Math.floor(diffMs / (1000 * 60 * 60))
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
  
  if (hours > 24) {
    const days = Math.floor(hours / 24)
    return `${days} day${days > 1 ? 's' : ''}`
  } else if (hours > 0) {
    return `${hours}h ${minutes}m`
  } else {
    return `${minutes}m`
  }
}

// Cancel order
router.patch(
  "/:orderId/cancel",
  [body("reason").notEmpty().withMessage("Cancellation reason is required")],
  async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation failed",
          errors: errors.array(),
        })
      }

      const order = await Order.findOne({
        $or: [{ orderId: req.params.orderId }, { _id: req.params.orderId }],
        customerId: req.user.userId,
      })

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        })
      }

      // Check if order can be cancelled
      if (["delivered", "cancelled"].includes(order.status)) {
        return res.status(400).json({
          success: false,
          message: "Order cannot be cancelled",
        })
      }

      // Update order
      order.status = "cancelled"
      order.cancellation = {
        reason: req.body.reason,
        cancelledBy: req.user.userId,
        cancelledAt: new Date(),
        refundAmount: order.payment.status === "paid" ? order.pricing.total : 0,
      }

      await order.save()

      // Send notification
      await sendNotification({
        userId: req.user.userId,
        type: "order_update",
        title: "Order Cancelled",
        message: `Your order ${order.orderId} has been cancelled.`,
        data: {
          orderId: order.orderId,
          refundAmount: order.cancellation.refundAmount,
        },
      })

      // Emit real-time update
      const io = req.app.get("io")
      io.to(`tracking-${order.orderId}`).emit("order-cancelled", {
        orderId: order.orderId,
        status: order.status,
      })

      res.json({
        success: true,
        message: "Order cancelled successfully",
        data: { order },
      })
    } catch (error) {
      console.error("Cancel order error:", error)
      res.status(500).json({
        success: false,
        message: "Failed to cancel order",
        error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
      })
    }
  },
)

module.exports = router
