const User = require('../models/User');
const Order = require('../models/Order');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const NotificationService = require('./enhancedNotificationService');

class UserService {
  constructor() {
    this.notificationService = new NotificationService();
  }

  // Register new user
  async registerUser(userData) {
    try {
      const { name, email, phone, password, address } = userData;

      // Validate input
      this.validateUserData(userData);

      // Check if user already exists
      const existingUser = await User.findOne({
        $or: [{ email }, { phone }]
      });

      if (existingUser) {
        throw new Error('User with this email or phone already exists');
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Create user
      const user = new User({
        name,
        email,
        phone,
        password: hashedPassword,
        addresses: address ? [address] : [],
        profile: {
          isVerified: false,
          loyaltyTier: 'bronze',
          totalOrders: 0,
          totalSpent: 0
        },
        preferences: {
          notifications: {
            email: true,
            sms: true,
            whatsapp: true,
            push: true
          },
          language: 'en',
          currency: 'INR'
        },
        createdAt: new Date()
      });

      await user.save();

      // Generate JWT token
      const token = this.generateToken(user._id);

      // Send welcome notification
      await this.sendWelcomeNotification(user);

      return {
        success: true,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          profile: user.profile
        },
        token,
        message: 'User registered successfully'
      };

    } catch (error) {
      console.error('User registration error:', error);
      throw new Error(`Registration failed: ${error.message}`);
    }
  }

  // Login user
  async loginUser(credentials) {
    try {
      const { email, phone, password } = credentials;

      if (!password) {
        throw new Error('Password is required');
      }

      if (!email && !phone) {
        throw new Error('Email or phone is required');
      }

      // Find user
      const query = email ? { email } : { phone };
      const user = await User.findOne(query);

      if (!user) {
        throw new Error('User not found');
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        throw new Error('Invalid password');
      }

      // Update last login
      user.lastLoginAt = new Date();
      await user.save();

      // Generate token
      const token = this.generateToken(user._id);

      return {
        success: true,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          profile: user.profile,
          addresses: user.addresses,
          preferences: user.preferences
        },
        token,
        message: 'Login successful'
      };

    } catch (error) {
      console.error('User login error:', error);
      throw new Error(`Login failed: ${error.message}`);
    }
  }

  // Get user profile
  async getUserProfile(userId) {
    try {
      const user = await User.findById(userId)
        .select('-password')
        .lean();

      if (!user) {
        throw new Error('User not found');
      }

      // Get user statistics
      const stats = await this.getUserStatistics(userId);

      return {
        success: true,
        user: {
          ...user,
          statistics: stats
        }
      };

    } catch (error) {
      console.error('Get user profile error:', error);
      throw new Error('Failed to get user profile');
    }
  }

  // Update user profile
  async updateUserProfile(userId, updateData) {
    try {
      const allowedUpdates = ['name', 'email', 'phone', 'addresses', 'preferences'];
      const updates = {};

      // Filter allowed updates
      Object.keys(updateData).forEach(key => {
        if (allowedUpdates.includes(key)) {
          updates[key] = updateData[key];
        }
      });

      // Validate email and phone if being updated
      if (updates.email) {
        const existingUser = await User.findOne({ 
          email: updates.email, 
          _id: { $ne: userId } 
        });
        if (existingUser) {
          throw new Error('Email already in use');
        }
      }

      if (updates.phone) {
        const existingUser = await User.findOne({ 
          phone: updates.phone, 
          _id: { $ne: userId } 
        });
        if (existingUser) {
          throw new Error('Phone number already in use');
        }
      }

      // Update user
      const user = await User.findByIdAndUpdate(
        userId,
        { $set: updates },
        { new: true, runValidators: true }
      ).select('-password');

      if (!user) {
        throw new Error('User not found');
      }

      return {
        success: true,
        user,
        message: 'Profile updated successfully'
      };

    } catch (error) {
      console.error('Update user profile error:', error);
      throw new Error(`Failed to update profile: ${error.message}`);
    }
  }

  // Change password
  async changePassword(userId, passwordData) {
    try {
      const { currentPassword, newPassword } = passwordData;

      if (!currentPassword || !newPassword) {
        throw new Error('Current password and new password are required');
      }

      if (newPassword.length < 6) {
        throw new Error('New password must be at least 6 characters long');
      }

      // Get user
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        throw new Error('Current password is incorrect');
      }

      // Hash new password
      const hashedNewPassword = await bcrypt.hash(newPassword, 12);

      // Update password
      user.password = hashedNewPassword;
      user.passwordChangedAt = new Date();
      await user.save();

      // Send notification
      await this.notificationService.sendSMS(
        user.phone,
        'SwiftShip: Your password has been changed successfully. If this wasn\'t you, please contact support immediately.'
      );

      return {
        success: true,
        message: 'Password changed successfully'
      };

    } catch (error) {
      console.error('Change password error:', error);
      throw new Error(`Failed to change password: ${error.message}`);
    }
  }

  // Add address
  async addAddress(userId, addressData) {
    try {
      this.validateAddress(addressData);

      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Add address
      const newAddress = {
        ...addressData,
        id: new Date().getTime().toString(),
        createdAt: new Date()
      };

      user.addresses.push(newAddress);
      await user.save();

      return {
        success: true,
        address: newAddress,
        message: 'Address added successfully'
      };

    } catch (error) {
      console.error('Add address error:', error);
      throw new Error(`Failed to add address: ${error.message}`);
    }
  }

  // Update address
  async updateAddress(userId, addressId, addressData) {
    try {
      this.validateAddress(addressData);

      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Find and update address
      const addressIndex = user.addresses.findIndex(addr => addr.id === addressId);
      if (addressIndex === -1) {
        throw new Error('Address not found');
      }

      user.addresses[addressIndex] = {
        ...user.addresses[addressIndex],
        ...addressData,
        updatedAt: new Date()
      };

      await user.save();

      return {
        success: true,
        address: user.addresses[addressIndex],
        message: 'Address updated successfully'
      };

    } catch (error) {
      console.error('Update address error:', error);
      throw new Error(`Failed to update address: ${error.message}`);
    }
  }

  // Delete address
  async deleteAddress(userId, addressId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Remove address
      user.addresses = user.addresses.filter(addr => addr.id !== addressId);
      await user.save();

      return {
        success: true,
        message: 'Address deleted successfully'
      };

    } catch (error) {
      console.error('Delete address error:', error);
      throw new Error('Failed to delete address');
    }
  }

  // Get user orders
  async getUserOrders(userId, page = 1, limit = 10, status = null) {
    try {
      const query = { userId };
      if (status) query.status = status;

      const orders = await Order.find(query)
        .populate('assignedAgent', 'name phone vehicleNumber')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .lean();

      const total = await Order.countDocuments(query);

      return {
        success: true,
        orders: orders.map(order => ({
          ...order,
          canCancel: this.canCancelOrder(order.status),
          canTrack: this.canTrackOrder(order.status),
          canRate: order.status === 'delivered' && !order.customerRating
        })),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };

    } catch (error) {
      console.error('Get user orders error:', error);
      throw new Error('Failed to get user orders');
    }
  }

  // Rate order
  async rateOrder(userId, orderId, rating, review = '') {
    try {
      if (rating < 1 || rating > 5) {
        throw new Error('Rating must be between 1 and 5');
      }

      const order = await Order.findOne({ orderId, userId });
      if (!order) {
        throw new Error('Order not found');
      }

      if (order.status !== 'delivered') {
        throw new Error('Can only rate delivered orders');
      }

      if (order.customerRating) {
        throw new Error('Order already rated');
      }

      // Update order rating
      order.customerRating = rating;
      order.customerReview = review;
      order.ratedAt = new Date();

      await order.save();

      // Update agent rating if assigned
      if (order.assignedAgent) {
        await this.updateAgentRating(order.assignedAgent, rating);
      }

      return {
        success: true,
        message: 'Order rated successfully',
        rating: {
          orderId,
          rating,
          review,
          ratedAt: order.ratedAt
        }
      };

    } catch (error) {
      console.error('Rate order error:', error);
      throw new Error(`Failed to rate order: ${error.message}`);
    }
  }

  // Get user statistics
  async getUserStatistics(userId) {
    try {
      const stats = await Order.aggregate([
        { $match: { userId: userId } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            completedOrders: {
              $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] }
            },
            cancelledOrders: {
              $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
            },
            totalSpent: { $sum: '$pricing.total' },
            avgRating: { $avg: '$customerRating' }
          }
        }
      ]);

      const userStats = stats[0] || {
        totalOrders: 0,
        completedOrders: 0,
        cancelledOrders: 0,
        totalSpent: 0,
        avgRating: 0
      };

      // Calculate loyalty tier
      const loyaltyTier = this.calculateLoyaltyTier(userStats.totalOrders, userStats.totalSpent);

      return {
        ...userStats,
        loyaltyTier,
        successRate: userStats.totalOrders > 0 ? 
          (userStats.completedOrders / userStats.totalOrders) * 100 : 0
      };

    } catch (error) {
      console.error('Get user statistics error:', error);
      return {
        totalOrders: 0,
        completedOrders: 0,
        cancelledOrders: 0,
        totalSpent: 0,
        avgRating: 0,
        loyaltyTier: 'bronze',
        successRate: 0
      };
    }
  }

  // Update loyalty tier
  async updateUserLoyalty(userId) {
    try {
      const stats = await this.getUserStatistics(userId);
      const newTier = this.calculateLoyaltyTier(stats.totalOrders, stats.totalSpent);

      const user = await User.findById(userId);
      if (user && user.profile.loyaltyTier !== newTier) {
        user.profile.loyaltyTier = newTier;
        user.profile.totalOrders = stats.totalOrders;
        user.profile.totalSpent = stats.totalSpent;
        await user.save();

        // Send tier upgrade notification
        if (this.getTierLevel(newTier) > this.getTierLevel(user.profile.loyaltyTier)) {
          await this.sendTierUpgradeNotification(user, newTier);
        }
      }

      return { success: true, tier: newTier };

    } catch (error) {
      console.error('Update user loyalty error:', error);
      return { success: false };
    }
  }

  // Utility methods
  validateUserData(data) {
    const { name, email, phone, password } = data;

    if (!name || name.length < 2) {
      throw new Error('Name must be at least 2 characters long');
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Valid email is required');
    }

    if (!phone || !/^[6-9]\d{9}$/.test(phone)) {
      throw new Error('Valid 10-digit phone number is required');
    }

    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters long');
    }
  }

  validateAddress(address) {
    const required = ['name', 'phone', 'address', 'city', 'state', 'pincode'];
    
    for (const field of required) {
      if (!address[field]) {
        throw new Error(`${field} is required`);
      }
    }

    if (!/^\d{6}$/.test(address.pincode)) {
      throw new Error('Valid 6-digit pincode is required');
    }

    if (!/^[6-9]\d{9}$/.test(address.phone)) {
      throw new Error('Valid phone number is required');
    }
  }

  generateToken(userId) {
    return jwt.sign(
      { userId },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );
  }

  calculateLoyaltyTier(totalOrders, totalSpent) {
    if (totalOrders >= 50 || totalSpent >= 50000) return 'platinum';
    if (totalOrders >= 25 || totalSpent >= 25000) return 'gold';
    if (totalOrders >= 10 || totalSpent >= 10000) return 'silver';
    return 'bronze';
  }

  getTierLevel(tier) {
    const levels = { bronze: 1, silver: 2, gold: 3, platinum: 4 };
    return levels[tier] || 1;
  }

  canCancelOrder(status) {
    return ['pending', 'confirmed'].includes(status);
  }

  canTrackOrder(status) {
    return ['confirmed', 'picked_up', 'in_transit', 'out_for_delivery'].includes(status);
  }

  async updateAgentRating(agentId, rating) {
    try {
      // This would update the agent's average rating
      // Implementation depends on your agent rating system
      console.log(`Updating agent ${agentId} rating with ${rating}`);
    } catch (error) {
      console.error('Update agent rating error:', error);
    }
  }

  async sendWelcomeNotification(user) {
    try {
      await this.notificationService.sendSMS(
        user.phone,
        `Welcome to SwiftShip, ${user.name}! Your account has been created successfully. Start booking your deliveries now!`
      );

      await this.notificationService.sendEmail(
        user.email,
        'Welcome to SwiftShip Couriers!',
        'welcome',
        {
          customerName: user.name,
          loginUrl: `${process.env.FRONTEND_URL}/login`
        }
      );

    } catch (error) {
      console.error('Send welcome notification error:', error);
    }
  }

  async sendTierUpgradeNotification(user, newTier) {
    try {
      const tierBenefits = {
        silver: '10% discount on all orders',
        gold: '15% discount + priority support',
        platinum: '20% discount + dedicated support + free insurance'
      };

      await this.notificationService.sendSMS(
        user.phone,
        `🎉 Congratulations ${user.name}! You've been upgraded to ${newTier.toUpperCase()} tier. Enjoy ${tierBenefits[newTier]}!`
      );

    } catch (error) {
      console.error('Send tier upgrade notification error:', error);
    }
  }

  // Password reset methods
  async requestPasswordReset(email) {
    try {
      const user = await User.findOne({ email });
      if (!user) {
        throw new Error('User not found');
      }

      // Generate reset token
      const resetToken = Math.random().toString(36).substring(2, 15);
      const resetExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

      user.passwordResetToken = resetToken;
      user.passwordResetExpires = resetExpires;
      await user.save();

      // Send reset email
      await this.notificationService.sendEmail(
        email,
        'Password Reset - SwiftShip',
        'password-reset',
        {
          customerName: user.name,
          resetToken,
          resetUrl: `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`
        }
      );

      return {
        success: true,
        message: 'Password reset link sent to your email'
      };

    } catch (error) {
      console.error('Request password reset error:', error);
      throw new Error('Failed to send password reset link');
    }
  }

  async resetPassword(token, newPassword) {
    try {
      const user = await User.findOne({
        passwordResetToken: token,
        passwordResetExpires: { $gt: new Date() }
      });

      if (!user) {
        throw new Error('Invalid or expired reset token');
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 12);

      // Update user
      user.password = hashedPassword;
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      user.passwordChangedAt = new Date();

      await user.save();

      return {
        success: true,
        message: 'Password reset successfully'
      };

    } catch (error) {
      console.error('Reset password error:', error);
      throw new Error('Failed to reset password');
    }
  }
}

module.exports = UserService;