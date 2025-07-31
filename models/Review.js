const mongoose = require("mongoose")

const reviewSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      maxlength: 1000,
    },
    categories: {
      delivery_speed: { type: Number, min: 1, max: 5 },
      package_condition: { type: Number, min: 1, max: 5 },
      customer_service: { type: Number, min: 1, max: 5 },
      value_for_money: { type: Number, min: 1, max: 5 },
    },
    response: {
      content: String,
      respondedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      respondedAt: Date,
    },
    isVerified: {
      type: Boolean,
      default: true,
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
    helpfulVotes: {
      type: Number,
      default: 0,
    },
    reportCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  },
)

// Indexes
reviewSchema.index({ orderId: 1 })
reviewSchema.index({ customerId: 1 })
reviewSchema.index({ rating: 1 })
reviewSchema.index({ createdAt: -1 })

// Ensure one review per order
reviewSchema.index({ orderId: 1 }, { unique: true })

module.exports = mongoose.model("Review", reviewSchema)
