"use client"

import { Navigation } from "@/components/navigation"
import { OrderSummary } from "@/components/OrderSummary"
import { motion } from "framer-motion"

export default function OrderConfirmationPage({ params }) {
  const { orderId } = params

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <Navigation />
      
      <div className="pt-20 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <OrderSummary orderId={orderId} />
          </motion.div>
        </div>
      </div>
    </div>
  )
}