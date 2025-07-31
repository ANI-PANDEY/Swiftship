// Pricing calculation service
const calculatePricing = async (orderData) => {
  const { package: pkg, delivery, sender, recipient } = orderData

  // Base pricing by delivery type
  const basePrices = {
    standard: 150,
    express: 250,
    same_day: 450,
    urgent: 750,
  }

  let basePrice = basePrices[delivery.type] || basePrices.standard

  // Weight-based pricing
  let weightCharge = 0
  if (pkg.weight > 2) {
    weightCharge = (pkg.weight - 2) * 50 // ₹50 per kg above 2kg
  }

  // Distance-based pricing (simplified)
  let distanceCharge = 0
  const senderCity = sender.address.city.toLowerCase()
  const recipientCity = recipient.address.city.toLowerCase()

  if (senderCity !== recipientCity) {
    distanceCharge = 100 // Inter-city charge
  }

  // Package size multiplier
  const sizeMultipliers = {
    small: 1,
    medium: 1.5,
    large: 2,
    extra_large: 3,
  }

  const sizeMultiplier = sizeMultipliers[pkg.size] || 1
  basePrice *= sizeMultiplier

  // Additional services
  let additionalServices = 0
  if (pkg.requiresSignature) additionalServices += 50
  if (pkg.isFragile) additionalServices += 80
  if (orderData.insurance) additionalServices += 100

  // Calculate subtotal
  const subtotal = basePrice + weightCharge + distanceCharge + additionalServices

  // Tax calculation (18% GST)
  const tax = subtotal * 0.18

  // Total
  const total = subtotal + tax

  return {
    basePrice: Math.round(basePrice),
    weightCharge: Math.round(weightCharge),
    distanceCharge: Math.round(distanceCharge),
    additionalServices: Math.round(additionalServices),
    tax: Math.round(tax),
    discount: 0,
    total: Math.round(total),
  }
}

module.exports = {
  calculatePricing,
}
