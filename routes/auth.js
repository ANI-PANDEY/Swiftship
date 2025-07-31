const express = require("express")
const jwt = require("jsonwebtoken")
const { body, validationResult } = require("express-validator")
const User = require("../models/User")
const { sendEmail } = require("../services/emailService")
const { authenticateToken } = require("../middleware/auth")
const router = express.Router()

// Register
router.post(
  "/register",
  [
    body("firstName").trim().isLength({ min: 2, max: 50 }).withMessage("First name must be 2-50 characters"),
    body("lastName").trim().isLength({ min: 2, max: 50 }).withMessage("Last name must be 2-50 characters"),
    body("email").isEmail().normalizeEmail().withMessage("Valid email is required"),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
    body("phone").isMobilePhone("en-IN").withMessage("Valid Indian phone number is required"),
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

      const { firstName, lastName, email, password, phone, whatsappNumber } = req.body

      // Check if user already exists
      const existingUser = await User.findOne({
        $or: [{ email }, { phone }],
      })

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "User already exists with this email or phone number",
        })
      }

      // Create new user
      const user = new User({
        firstName,
        lastName,
        email,
        password,
        phone,
        whatsappNumber: whatsappNumber || phone,
      })

      await user.save()

      // Generate JWT token
      const token = jwt.sign({ userId: user._id, email: user.email }, process.env.JWT_SECRET || "fallback_secret", {
        expiresIn: "7d",
      })

      // Send welcome email
      try {
        await sendEmail({
          to: email,
          subject: "Welcome to SwiftShip Couriers!",
          template: "welcome",
          data: { firstName, lastName },
        })
      } catch (emailError) {
        console.error("Welcome email failed:", emailError)
      }

      res.status(201).json({
        success: true,
        message: "User registered successfully",
        data: {
          user,
          token,
        },
      })
    } catch (error) {
      console.error("Registration error:", error)
      res.status(500).json({
        success: false,
        message: "Registration failed",
        error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
      })
    }
  },
)

// Login
router.post(
  "/login",
  [
    body("email").isEmail().normalizeEmail().withMessage("Valid email is required"),
    body("password").notEmpty().withMessage("Password is required"),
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

      const { email, password } = req.body

      // Find user
      const user = await User.findOne({ email, isActive: true })
      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Invalid credentials",
        })
      }

      // Check password
      const isPasswordValid = await user.comparePassword(password)
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: "Invalid credentials",
        })
      }

      // Update last login
      user.lastLogin = new Date()
      await user.save()

      // Generate JWT token
      const token = jwt.sign(
        { userId: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET || "fallback_secret",
        { expiresIn: "7d" },
      )

      res.json({
        success: true,
        message: "Login successful",
        data: {
          user,
          token,
        },
      })
    } catch (error) {
      console.error("Login error:", error)
      res.status(500).json({
        success: false,
        message: "Login failed",
        error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
      })
    }
  },
)

// Google OAuth login
router.post(
  "/google",
  [
    body("googleId").notEmpty().withMessage("Google ID is required"),
    body("email").isEmail().normalizeEmail().withMessage("Valid email is required"),
    body("firstName").notEmpty().withMessage("First name is required"),
    body("lastName").notEmpty().withMessage("Last name is required"),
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

      const { googleId, email, firstName, lastName, avatar } = req.body

      // Check if user exists
      let user = await User.findOne({
        $or: [{ email }, { googleId }],
      })

      if (user) {
        // Update existing user
        user.googleId = googleId
        user.avatar = avatar
        user.lastLogin = new Date()
        user.isVerified = true
        await user.save()
      } else {
        // Create new user
        user = new User({
          firstName,
          lastName,
          email,
          googleId,
          avatar,
          phone: "0000000000", // Placeholder, user can update later
          isVerified: true,
          lastLogin: new Date(),
        })
        await user.save()
      }

      // Generate JWT token
      const token = jwt.sign(
        { userId: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET || "fallback_secret",
        { expiresIn: "7d" },
      )

      res.json({
        success: true,
        message: "Google login successful",
        data: {
          user,
          token,
        },
      })
    } catch (error) {
      console.error("Google login error:", error)
      res.status(500).json({
        success: false,
        message: "Google login failed",
        error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
      })
    }
  },
)

// Get current user
router.get("/me", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      })
    }

    res.json({
      success: true,
      data: { user },
    })
  } catch (error) {
    console.error("Get user error:", error)
    res.status(500).json({
      success: false,
      message: "Failed to get user data",
      error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
    })
  }
})

// Refresh token
router.post("/refresh", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      })
    }

    // Generate new token
    const token = jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET || "fallback_secret",
      { expiresIn: "7d" },
    )

    res.json({
      success: true,
      message: "Token refreshed successfully",
      data: { token },
    })
  } catch (error) {
    console.error("Token refresh error:", error)
    res.status(500).json({
      success: false,
      message: "Token refresh failed",
      error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
    })
  }
})

// Logout
router.post("/logout", authenticateToken, async (req, res) => {
  try {
    // In a production app, you might want to blacklist the token
    // For now, we'll just return success
    res.json({
      success: true,
      message: "Logged out successfully",
    })
  } catch (error) {
    console.error("Logout error:", error)
    res.status(500).json({
      success: false,
      message: "Logout failed",
      error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
    })
  }
})

module.exports = router
