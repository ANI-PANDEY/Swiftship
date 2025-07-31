const express = require("express")
const { body, validationResult, query } = require("express-validator")
const Review = require("../models/Review")
const Order = require("../models/Order")
const User = require("../models/User")
const router = express.Router()

// Create review
router.post(
  "/",
  [
    body("orderId").isMongoId().withMessage("Valid order ID is required"),
    body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5"),
    body("comment").optional().isLength({ max: 1000 }).withMessage("Comment must be less than 1000 characters"),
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

      const { orderId, rating, comment, categories } = req.body

      // Check if order exists and belongs to user
      const order = await Order.findOne({
        _id: orderId,
        customerId: req.user.userId,
        status: "delivered",
      })

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found or not eligible for review",
        })
      }

      // Check if review already exists
      const existingReview = await Review.findOne({ orderId })
      if (existingReview) {
        return res.status(400).json({
          success: false,
          message: "Review already exists for this order",
        })
      }

      // Create review
      const review = new Review({
        orderId,
        customerId: req.user.userId,
        rating,
        comment,
        categories,
      })

      await review.save()

      // Update user's average rating
      const userReviews = await Review.find({ customerId: req.user.userId })
      const averageRating = userReviews.reduce((sum, r) => sum + r.rating, 0) / userReviews.length

      await User.findByIdAndUpdate(req.user.userId, {
        "stats.averageRating": averageRating,
      })

      res.status(201).json({
        success: true,
        message: "Review created successfully",
        data: { review },
      })
    } catch (error) {
      console.error("Create review error:", error)
      res.status(500).json({
        success: false,
        message: "Failed to create review",
        error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
      })
    }
  },
)

// Get user reviews
router.get(
  "/",
  [
    query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
    query("limit").optional().isInt({ min: 1, max: 50 }).withMessage("Limit must be between 1 and 50"),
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

      const reviews = await Review.find({ customerId: req.user.userId })
        .populate("orderId", "orderId recipient.name createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)

      const total = await Review.countDocuments({ customerId: req.user.userId })

      res.json({
        success: true,
        data: {
          reviews,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
        },
      })
    } catch (error) {
      console.error("Get reviews error:", error)
      res.status(500).json({
        success: false,
        message: "Failed to get reviews",
        error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
      })
    }
  },
)

// Get public reviews (for homepage/testimonials)
router.get(
  "/public",
  [
    query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
    query("limit").optional().isInt({ min: 1, max: 20 }).withMessage("Limit must be between 1 and 20"),
    query("rating").optional().isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5"),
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

      const query = {
        isPublic: true,
        isVerified: true,
        comment: { $exists: true, $ne: "" },
      }

      if (req.query.rating) {
        query.rating = Number.parseInt(req.query.rating)
      }

      const reviews = await Review.find(query)
        .populate("customerId", "firstName lastName")
        .populate("orderId", "orderId delivery.type")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)

      const total = await Review.countDocuments(query)

      // Calculate average rating
      const avgRating = await Review.aggregate([
        { $match: { isPublic: true, isVerified: true } },
        { $group: { _id: null, averageRating: { $avg: "$rating" } } },
      ])

      res.json({
        success: true,
        data: {
          reviews,
          averageRating: avgRating[0]?.averageRating || 0,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit),
          },
        },
      })
    } catch (error) {
      console.error("Get public reviews error:", error)
      res.status(500).json({
        success: false,
        message: "Failed to get public reviews",
        error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
      })
    }
  },
)

module.exports = router
