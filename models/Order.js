const mongoose = require("mongoose")
const { v4: uuidv4 } = require("uuid")

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      unique: true,
      default: () => "SW" + uuidv4().replace(/-/g, "").substring(0, 9).toUpperCase(),
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "picked_up",
        "in_transit",
        "out_for_delivery",
        "delivered",
        "cancelled",
        "returned",
        "help &support",

      ],
      default: "pending",
    },
    sender: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
      address: {
        street: { type: String, required: true },
        city: { type: String, required: true },
        state: { type: String, required: true },
        zipCode: { type: String, required: true },
        country: { type: String, default: "India" },
        coordinates: {
          lat: Number,
          lng: Number,
        },
      },
    },
    recipient: {
      name: { type: String, required: true },
      email: String,
      phone: { type: String, required: true },
      address: {
        street: { type: String, required: true },
        city: { type: String, required: true },
        state: { type: String, required: true },
        zipCode: { type: String, required: true },
        country: { type: String, default: "India" },
        coordinates: {
          lat: Number,
          lng: Number,
        },
      },
    },
    package: {
      description: { type: String, required: true },
      weight: { type: Number, required: true }, // in kg
      dimensions: {
        length: Number, // in cm
        width: Number,
        height: Number,
      },
      value: { type: Number, default: 0 }, // declared value
      category: {
        type: String,
        enum: ["documents", "electronics", "clothing", "food", "fragile", "other"],
        default: "other",
      },
      specialInstructions: String,
      isFragile: { type: Boolean, default: false },
      requiresSignature: { type: Boolean, default: false },
    },
    delivery: {
      type: {
        type: String,
        enum: ["standard", "express", "same_day", "urgent"],
        required: true,
      },
      estimatedDate: Date,
      actualDate: Date,
      timeSlot: {
        type: String,
        enum: ["morning", "afternoon", "evening", "anytime"],
        default: "anytime",
      },
      instructions: String,
    },
    pricing: {
      basePrice: { type: Number, required: true },
      weightCharge: { type: Number, default: 0 },
      distanceCharge: { type: Number, default: 0 },
      urgencyCharge: { type: Number, default: 0 },
      insuranceCharge: { type: Number, default: 0 },
      additionalServices: { type: Number, default: 0 },
      tax: { type: Number, default: 0 },
      discount: { type: Number, default: 0 },
      total: { type: Number, required: true },
    },
    payment: {
      method: {
        type: String,
        enum: ["cash", "card", "upi", "wallet", "cod"],
        default: "cash on delivery",
      },
      status: {
        type: String,
        enum: ["pending", "paid", "failed", "refunded"],
        default: "pending",
      },
      transactionId: String,
      paidAt: Date,
    },
    tracking: {
      currentLocation: {
        address: String,
        coordinates: {
          lat: Number,
          lng: Number,
        },
      },
      estimatedDelivery: Date,
      timeline: [
        {
          status: String,
          title: String,
          description: String,
          timestamp: { type: Date, default: Date.now },
          location: String,
          coordinates: {
            lat: Number,
            lng: Number,
          },
          updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
          },
        },
      ],
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    notes: [
      {
        content: String,
        addedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    cancellation: {
      reason: String,
      cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      cancelledAt: Date,
      refundAmount: Number,
    },
  },
  {
    timestamps: true,
  },
)
orderSchema.index({ orderId: 1 })
orderSchema.index({ customerId: 1 })
orderSchema.index({ status: 1 })
orderSchema.index({ "sender.address.city": 1 })
orderSchema.index({ "recipient.address.city": 1 })
orderSchema.index({ createdAt: -1 })
orderSchema.pre("save", function (next) {
  if (this.isModified("status") && !this.isNew) {
    const statusUpdate = {
      status: this.status,
      title: this.getStatusTitle(this.status),
      description: this.getStatusDescription(this.status),
      timestamp: new Date(),
      location: this.tracking.currentLocation?.address || "Unknown",
    }

    this.tracking.timeline.push(statusUpdate)
  }
  next()
})
orderSchema.methods.getStatusTitle = (status) => {
  const titles = {
    pending: "Order Placed",
    confirmed: "Order Confirmed",
    picked_up: "Package Picked Up",
    in_transit: "In Transit",
    out_for_delivery: "Out for Delivery",
    delivered: "Delivered",
    cancelled: "Cancelled",
    returned: "Returned",
  }
  return titles[status] || "Status Updated"
}
orderSchema.methods.getStatusDescription = (status) => {
  const descriptions = {
    pending: "Your order has been placed and is being processed",
    confirmed: "Your order has been confirmed and will be picked up soon",
    picked_up: "Package has been collected from sender",
    in_transit: "Package is on the way to destination",
    out_for_delivery: "Package is out for delivery",
    delivered: "Package has been delivered successfully",
    cancelled: "Order has been cancelled",
    returned: "Package has been returned to sender",
  }
  return descriptions[status] || "Order status has been updated"
}

module.exports = mongoose.model("Order", orderSchema)
