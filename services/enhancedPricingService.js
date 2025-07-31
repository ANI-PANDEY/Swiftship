const Pricing = require('../models/Pricing');

class PricingService {
  constructor() {
    // Base pricing configuration
    this.basePricing = {
      urgent: { base: 200, perKm: 8, perKg: 50 },
      same_day: { base: 100, perKm: 5, perKg: 30 },
      express: { base: 80, perKm: 3, perKg: 20 },
      standard: { base: 50, perKm: 2, perKg: 15 }
    };

    // City distance matrix (in km)
    this.cityDistances = {
      'Delhi-Mumbai': 1400,
      'Delhi-Bangalore': 2150,
      'Delhi-Chennai': 2180,
      'Delhi-Kolkata': 1500,
      'Mumbai-Bangalore': 980,
      'Mumbai-Chennai': 1340,
      'Mumbai-Kolkata': 2000,
      'Bangalore-Chennai': 350,
      'Bangalore-Kolkata': 1870,
      'Chennai-Kolkata': 1670
    };

    // Additional service charges
    this.additionalServices = {
      insurance: { rate: 0.02, minimum: 10 }, // 2% of declared value, min ₹10
      fragile_handling: 50,
      express_pickup: 30,
      weekend_delivery: 100,
      evening_delivery: 75,
      signature_required: 25,
      photo_proof: 15,
      sms_updates: 5,
      whatsapp_updates: 10
    };

    // Discount rules
    this.discountRules = {
      bulk: { threshold: 10, discount: 0.15 }, // 15% off for 10+ orders
      corporate: { discount: 0.20 }, // 20% off for corporate accounts
      loyalty: { 
        bronze: 0.05, // 5% off
        silver: 0.10, // 10% off
        gold: 0.15,   // 15% off
        platinum: 0.20 // 20% off
      }
    };
  }

  // Calculate comprehensive pricing
  async calculatePricing(params) {
    try {
      const {
        weight,
        dimensions,
        serviceType,
        fromCity,
        toCity,
        fromArea,
        toArea,
        declaredValue = 0,
        additionalServices = [],
        userType = 'regular',
        loyaltyTier = null,
        isWeekend = false,
        pickupTime = null
      } = params;

      // Validate inputs
      this.validatePricingParams(params);

      // Calculate base price
      const basePrice = this.calculateBasePrice(serviceType, weight);

      // Calculate distance charge
      const distanceCharge = this.calculateDistanceCharge(serviceType, fromCity, toCity);

      // Calculate dimensional weight charge
      const dimensionalCharge = this.calculateDimensionalCharge(dimensions, weight);

      // Calculate additional services
      const additionalCharges = this.calculateAdditionalServices(
        additionalServices, 
        declaredValue, 
        isWeekend, 
        pickupTime
      );

      // Calculate subtotal
      const subtotal = basePrice + distanceCharge + dimensionalCharge + additionalCharges;

      // Apply discounts
      const discounts = this.calculateDiscounts(subtotal, userType, loyaltyTier);

      // Calculate taxes
      const taxes = this.calculateTaxes(subtotal - discounts.total);

      // Final total
      const total = subtotal - discounts.total + taxes.total;

      // Create detailed breakdown
      const breakdown = {
        basePrice,
        distanceCharge,
        dimensionalCharge,
        additionalCharges,
        subtotal,
        discounts,
        taxes,
        total: Math.round(total * 100) / 100,
        currency: 'INR'
      };

      // Save pricing calculation for analytics
      await this.savePricingCalculation(params, breakdown);

      return {
        success: true,
        pricing: breakdown,
        estimatedDelivery: this.getEstimatedDelivery(serviceType, fromCity, toCity),
        alternatives: await this.getAlternativePricing(params)
      };

    } catch (error) {
      console.error('Pricing calculation error:', error);
      throw new Error(`Failed to calculate pricing: ${error.message}`);
    }
  }

  // Get pricing for multiple service types
  async getComprehensivePricing(params) {
    try {
      const serviceTypes = ['standard', 'express', 'same_day', 'urgent'];
      const pricingOptions = [];

      for (const serviceType of serviceTypes) {
        try {
          const pricing = await this.calculatePricing({
            ...params,
            serviceType
          });
          
          pricingOptions.push({
            serviceType,
            name: this.getServiceName(serviceType),
            description: this.getServiceDescription(serviceType),
            ...pricing
          });
        } catch (error) {
          console.error(`Error calculating ${serviceType} pricing:`, error);
        }
      }

      return {
        success: true,
        options: pricingOptions,
        recommended: this.getRecommendedService(pricingOptions, params)
      };

    } catch (error) {
      console.error('Comprehensive pricing error:', error);
      throw new Error(`Failed to get comprehensive pricing: ${error.message}`);
    }
  }

  // Calculate base price
  calculateBasePrice(serviceType, weight) {
    const pricing = this.basePricing[serviceType];
    if (!pricing) {
      throw new Error(`Invalid service type: ${serviceType}`);
    }

    return pricing.base + (Math.max(0, weight - 1) * pricing.perKg);
  }

  // Calculate distance-based charges
  calculateDistanceCharge(serviceType, fromCity, toCity) {
    const distance = this.getDistance(fromCity, toCity);
    const pricing = this.basePricing[serviceType];
    
    return distance * pricing.perKm;
  }

  // Calculate dimensional weight charges
  calculateDimensionalCharge(dimensions, actualWeight) {
    if (!dimensions || !dimensions.length || !dimensions.width || !dimensions.height) {
      return 0;
    }

    // Calculate dimensional weight (L × W × H / 5000)
    const dimensionalWeight = (dimensions.length * dimensions.width * dimensions.height) / 5000;
    
    // Use higher of actual weight or dimensional weight
    const chargeableWeight = Math.max(actualWeight, dimensionalWeight);
    
    // Additional charge if dimensional weight is higher
    return chargeableWeight > actualWeight ? (chargeableWeight - actualWeight) * 10 : 0;
  }

  // Calculate additional service charges
  calculateAdditionalServices(services, declaredValue, isWeekend, pickupTime) {
    let total = 0;

    services.forEach(service => {
      switch (service) {
        case 'insurance':
          total += Math.max(
            declaredValue * this.additionalServices.insurance.rate,
            this.additionalServices.insurance.minimum
          );
          break;
        case 'weekend_delivery':
          if (isWeekend) {
            total += this.additionalServices.weekend_delivery;
          }
          break;
        case 'evening_delivery':
          if (pickupTime && this.isEveningTime(pickupTime)) {
            total += this.additionalServices.evening_delivery;
          }
          break;
        default:
          if (this.additionalServices[service]) {
            total += this.additionalServices[service];
          }
      }
    });

    return total;
  }

  // Calculate applicable discounts
  calculateDiscounts(subtotal, userType, loyaltyTier) {
    const discounts = {
      corporate: 0,
      loyalty: 0,
      bulk: 0,
      promotional: 0,
      total: 0
    };

    // Corporate discount
    if (userType === 'corporate') {
      discounts.corporate = subtotal * this.discountRules.corporate.discount;
    }

    // Loyalty discount
    if (loyaltyTier && this.discountRules.loyalty[loyaltyTier]) {
      discounts.loyalty = subtotal * this.discountRules.loyalty[loyaltyTier];
    }

    // Calculate total discounts
    discounts.total = discounts.corporate + discounts.loyalty + discounts.bulk + discounts.promotional;

    return discounts;
  }

  // Calculate taxes
  calculateTaxes(amount) {
    const gst = amount * 0.18; // 18% GST
    
    return {
      gst: Math.round(gst * 100) / 100,
      total: Math.round(gst * 100) / 100
    };
  }

  // Get distance between cities
  getDistance(fromCity, toCity) {
    const key1 = `${fromCity}-${toCity}`;
    const key2 = `${toCity}-${fromCity}`;
    
    return this.cityDistances[key1] || this.cityDistances[key2] || 50; // Default 50km for same city
  }

  // Get estimated delivery time
  getEstimatedDelivery(serviceType, fromCity, toCity) {
    const distance = this.getDistance(fromCity, toCity);
    const baseHours = {
      urgent: 2,
      same_day: 8,
      express: 24,
      standard: 72
    };

    // Add extra time for long distances
    const extraHours = distance > 500 ? Math.floor(distance / 500) * 12 : 0;
    const totalHours = baseHours[serviceType] + extraHours;

    const deliveryDate = new Date();
    deliveryDate.setHours(deliveryDate.getHours() + totalHours);

    return {
      hours: totalHours,
      date: deliveryDate,
      description: this.getDeliveryDescription(serviceType, totalHours)
    };
  }

  // Get alternative pricing options
  async getAlternativePricing(params) {
    const alternatives = [];
    const currentService = params.serviceType;

    // Suggest faster option
    if (currentService === 'standard') {
      const express = await this.calculatePricing({ ...params, serviceType: 'express' });
      alternatives.push({
        type: 'faster',
        serviceType: 'express',
        name: 'Express Delivery',
        pricing: express.pricing,
        benefit: 'Deliver 2 days faster'
      });
    }

    // Suggest cheaper option
    if (currentService !== 'standard') {
      const standard = await this.calculatePricing({ ...params, serviceType: 'standard' });
      alternatives.push({
        type: 'cheaper',
        serviceType: 'standard',
        name: 'Standard Delivery',
        pricing: standard.pricing,
        benefit: `Save ₹${Math.round(params.total - standard.pricing.total)}`
      });
    }

    return alternatives;
  }

  // Utility methods
  validatePricingParams(params) {
    if (!params.weight || params.weight <= 0) {
      throw new Error('Valid weight is required');
    }
    if (!params.serviceType) {
      throw new Error('Service type is required');
    }
    if (!this.basePricing[params.serviceType]) {
      throw new Error('Invalid service type');
    }
  }

  getServiceName(serviceType) {
    const names = {
      urgent: 'Urgent Delivery (2 hours)',
      same_day: 'Same Day Delivery',
      express: 'Express Delivery (1 day)',
      standard: 'Standard Delivery (3 days)'
    };
    return names[serviceType] || serviceType;
  }

  getServiceDescription(serviceType) {
    const descriptions = {
      urgent: 'Fastest delivery within 2 hours for urgent packages',
      same_day: 'Delivered on the same day within your city',
      express: 'Next day delivery with priority handling',
      standard: 'Economical delivery within 3 business days'
    };
    return descriptions[serviceType] || '';
  }

  getDeliveryDescription(serviceType, hours) {
    if (hours <= 2) return 'Within 2 hours';
    if (hours <= 8) return 'Same day delivery';
    if (hours <= 24) return 'Next day delivery';
    if (hours <= 72) return 'Within 3 business days';
    return `Within ${Math.ceil(hours / 24)} days`;
  }

  getRecommendedService(options, params) {
    // Logic to recommend best service based on user preferences
    // For now, recommend express as a balance of speed and cost
    return options.find(option => option.serviceType === 'express') || options[0];
  }

  isEveningTime(time) {
    const hour = new Date(time).getHours();
    return hour >= 18 || hour <= 6;
  }

  async savePricingCalculation(params, breakdown) {
    try {
      const pricing = new Pricing({
        params,
        breakdown,
        timestamp: new Date()
      });
      await pricing.save();
    } catch (error) {
      console.error('Error saving pricing calculation:', error);
    }
  }

  // Get pricing analytics
  async getPricingAnalytics(timeframe = '30d') {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(timeframe));

      const analytics = await Pricing.aggregate([
        { $match: { timestamp: { $gte: startDate } } },
        {
          $group: {
            _id: '$params.serviceType',
            count: { $sum: 1 },
            avgPrice: { $avg: '$breakdown.total' },
            totalRevenue: { $sum: '$breakdown.total' }
          }
        }
      ]);

      return {
        success: true,
        analytics,
        timeframe
      };

    } catch (error) {
      console.error('Pricing analytics error:', error);
      throw new Error('Failed to get pricing analytics');
    }
  }
}

module.exports = PricingService;