const express = require("express")
const Order = require("../models/Order")
const router = express.Router()

// Get tracking information (public endpoint)
router.get("/:trackingId", async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.trackingId,
    }).select("-payment -notes -cancellation")

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Tracking ID not found",
      })
    }

    // Prepare tracking data
    const trackingData = {
      orderId: order.orderId,
      status: order.status,
      sender: {
        name: order.sender.name,
        city: order.sender.address.city,
        state: order.sender.address.state,
      },
      recipient: {
        name: order.recipient.name,
        city: order.recipient.address.city,
        state: order.recipient.address.state,
        phone: order.recipient.phone,
      },
      package: {
        description: order.package.description,
        weight: order.package.weight,
      },
      delivery: {
        type: order.delivery.type,
        estimatedDate: order.delivery.estimatedDate,
        actualDate: order.delivery.actualDate,
      },
      tracking: order.tracking,
      createdAt: order.createdAt,
    }

    res.json({
      success: true,
      data: trackingData,
    })
  } catch (error) {
    console.error("Tracking error:", error)
    res.status(500).json({
      success: false,
      message: "Failed to get tracking information",
      error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
    })
  }
})

// Get live location (WebSocket endpoint simulation)
router.get("/:trackingId/live", async (req, res) => {
  try {
    const order = await Order.findOne({
      orderId: req.params.trackingId,
    }).select("tracking.currentLocation orderId status")

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Tracking ID not found",
      })
    }

    // Simulate live location data
    const liveData = {
      orderId: order.orderId,
      status: order.status,
      currentLocation: order.tracking.currentLocation || {
        address: "Location updating...",
        coordinates: { lat: 28.6139, lng: 77.209 }, // Default to Delhi
      },
      lastUpdated: new Date(),
      estimatedArrival: order.tracking.estimatedDelivery,
    }

    res.json({
      success: true,
      data: liveData,
    })
  } catch (error) {
    console.error("Live tracking error:", error)
    res.status(500).json({
      success: false,
      message: "Failed to get live tracking",
      error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
    })
  }
})

module.exports = router
