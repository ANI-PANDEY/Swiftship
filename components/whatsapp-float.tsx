"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { MessageCircle, X } from "lucide-react"
import { getCustomerByEmail } from "@/lib/customer-data"

export function WhatsAppFloat() {
  const [isOpen, setIsOpen] = useState(false)
  const [customerPhone, setCustomerPhone] = useState("")

  useEffect(() => {
    const email = localStorage.getItem("user-email")
    if (email) {
      const customer = getCustomerByEmail(email)
      if (customer?.whatsappNumber) {
        setCustomerPhone(customer.whatsappNumber.replace("+", ""))
      }
    }
  }, [])

  const whatsappNumber = "916203130623" // Default support number
  const defaultMessage = "Hello SwiftShip! I need help with my delivery."

  const quickMessages = [
    { text: "Track my package", message: "Hi! I want to track my package. My tracking ID is: " },
    { text: "Book a delivery", message: "Hello! I want to book a delivery service." },
    { text: "Pricing inquiry", message: "Hi! Can you help me with pricing for delivery?" },
    { text: "General support", message: "Hello! I need help with SwiftShip services." },
    { text: "Order status update", message: "Hi! I need an update on my recent order status." },
  ]

  const openWhatsApp = (message: string = defaultMessage) => {
    const encodedMessage = encodeURIComponent(message)
    window.open(`https://wa.me/${whatsappNumber}?text=${encodedMessage}`, "_blank")
    setIsOpen(false)
  }

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.8 }}
            className="mb-4 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-4 w-72 sm:w-80 max-w-[calc(100vw-2rem)]"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                  <MessageCircle className="h-4 w-4 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">SwiftShip Support</h3>
                  <p className="text-xs text-green-600">Online now</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Hi there! 👋 How can we help you today?</p>

            <div className="space-y-2">
              {quickMessages.map((item, index) => (
                <button
                  key={index}
                  onClick={() => openWhatsApp(item.message)}
                  className="w-full text-left p-2 rounded-lg bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors text-sm text-gray-700 dark:text-gray-300"
                >
                  {item.text}
                </button>
              ))}
            </div>

            <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
              <button
                onClick={() => openWhatsApp()}
                className="w-full bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle className="h-4 w-4" />
                Start Chat
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WhatsApp Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="bg-green-500 hover:bg-green-600 text-white p-3 sm:p-4 rounded-full shadow-lg transition-colors relative"
      >
        <MessageCircle className="h-5 w-5 sm:h-6 sm:w-6" />

        {/* Notification dot for new messages */}
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
      </motion.button>

      {/* Pulse animation */}
      <div className="absolute inset-0 bg-green-500 rounded-full animate-ping opacity-20"></div>
    </div>
  )
}
