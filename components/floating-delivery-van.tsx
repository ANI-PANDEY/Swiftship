"use client"

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Truck, Package, MapPin, Clock } from 'lucide-react'

export function FloatingDeliveryVan() {
  const [animationKey, setAnimationKey] = useState(0)
  const [currentMessage, setCurrentMessage] = useState(0)

  const messages = [
    { text: "📦 Package picked up!", icon: "🏭", color: "from-blue-500 to-cyan-500" },
    { text: "🚛 On the way to you!", icon: "🛣️", color: "from-purple-500 to-pink-500" },
    { text: "📍 Almost there!", icon: "🏠", color: "from-green-500 to-emerald-500" },
    { text: "✅ Delivered safely!", icon: "🎉", color: "from-orange-500 to-red-500" }
  ]

  useEffect(() => {
    // Cycle through messages
    const messageTimer = setInterval(() => {
      setCurrentMessage((prev) => (prev + 1) % messages.length)
    }, 1500)

    // Restart animation every 8 seconds
    const restartTimer = setInterval(() => {
      setAnimationKey(prev => prev + 1)
    }, 8000)

    return () => {
      clearInterval(messageTimer)
      clearInterval(restartTimer)
    }
  }, [])

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={animationKey}
        initial={{ x: '-200px', y: 0 }}
        animate={{ 
          x: 'calc(100vw + 200px)',
          y: [0, -10, 0, -5, 0]
        }}
        exit={{ x: 'calc(100vw + 200px)', opacity: 0 }}
        transition={{
          x: { duration: 5, ease: "linear" },
          y: { duration: 2, repeat: Infinity, ease: "easeInOut" }
        }}
        className="fixed bottom-20 left-0 z-50 pointer-events-none"
      >
          <div className="flex items-center gap-4">
            {/* Delivery Van */}
            <div className="relative">
              {/* Van Body */}
              <div className="w-16 h-12 bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg shadow-2xl relative overflow-hidden">
                {/* Van Details */}
                <div className="absolute inset-0 bg-gradient-to-b from-blue-500/30 to-transparent"></div>
                <div className="absolute top-2 left-2 w-3 h-2 bg-white/40 rounded-sm"></div>
                <div className="absolute bottom-2 left-2 w-2 h-2 bg-white/60 rounded-full"></div>
                <div className="absolute bottom-2 right-2 w-2 h-2 bg-white/60 rounded-full"></div>
                
                {/* Truck Icon */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <Truck className="w-6 h-6 text-white" />
                </div>
                
                {/* Speed Lines */}
                <motion.div
                  animate={{ x: [0, -30, 0] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                  className="absolute -left-4 top-1/2 transform -translate-y-1/2"
                >
                  <div className="flex space-x-1">
                    <div className="w-2 h-1 bg-blue-300 opacity-60 rounded-full"></div>
                    <div className="w-2 h-1 bg-blue-300 opacity-40 rounded-full"></div>
                    <div className="w-2 h-1 bg-blue-300 opacity-20 rounded-full"></div>
                  </div>
                </motion.div>
              </div>

              {/* Floating Package */}
              <motion.div
                animate={{ 
                  y: [0, -8, 0],
                  rotate: [0, 5, -5, 0]
                }}
                transition={{ 
                  duration: 1.5, 
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-r from-orange-500 to-red-500 rounded shadow-lg flex items-center justify-center"
              >
                <Package className="w-3 h-3 text-white" />
              </motion.div>

              {/* GPS Signal */}
              <motion.div
                animate={{ scale: [1, 1.2, 1], opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute -top-1 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-green-500 rounded-full"
              >
                <div className="absolute inset-0 bg-green-400 rounded-full animate-ping"></div>
              </motion.div>
            </div>

            {/* Message Bubble */}
            <motion.div
              key={currentMessage}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="relative"
            >
              <div className={`bg-gradient-to-r ${messages[currentMessage].color} text-white px-4 py-2 rounded-2xl shadow-2xl max-w-xs`}>
                <div className="flex items-center gap-2">
                  <span className="text-lg">{messages[currentMessage].icon}</span>
                  <span className="font-semibold text-sm whitespace-nowrap">
                    {messages[currentMessage].text}
                  </span>
                </div>
                
                {/* Speech Bubble Arrow */}
                <div className="absolute left-0 top-1/2 transform -translate-x-2 -translate-y-1/2 w-0 h-0 border-t-4 border-b-4 border-r-8 border-transparent border-r-current"></div>
              </div>
            </motion.div>

            {/* Dust Cloud Trail */}
            <div className="absolute -left-8 top-1/2 transform -translate-y-1/2">
              {[...Array(4)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{ 
                    scale: [0, 1, 0],
                    opacity: [0, 0.3, 0],
                    x: [0, -20, -40]
                  }}
                  transition={{ 
                    duration: 1.5,
                    delay: i * 0.2,
                    repeat: Infinity,
                    repeatDelay: 0.5
                  }}
                  className="absolute w-3 h-3 bg-gray-400 dark:bg-gray-600 rounded-full"
                  style={{ 
                    left: `${i * -8}px`,
                    top: `${Math.random() * 10 - 5}px`
                  }}
                />
              ))}
            </div>
          </div>
        </motion.div>
    </AnimatePresence>
  )
}

// Notification-style floating van for specific events
export function NotificationDeliveryVan({ message, onComplete }: { 
  message: string
  onComplete?: () => void 
}) {
  return (
    <motion.div
      initial={{ x: '100%', y: 0 }}
      animate={{ x: '-100%' }}
      exit={{ x: '-100%', opacity: 0 }}
      transition={{ duration: 8, ease: "linear" }}
      onAnimationComplete={onComplete}
      className="fixed top-24 right-0 z-50 pointer-events-none"
    >
      <div className="flex items-center gap-3 bg-white dark:bg-gray-800 shadow-2xl rounded-l-2xl pl-4 pr-6 py-3 border-r-4 border-blue-500">
        {/* Mini Van */}
        <div className="w-8 h-6 bg-gradient-to-r from-blue-600 to-blue-700 rounded flex items-center justify-center">
          <Truck className="w-4 h-4 text-white" />
        </div>
        
        {/* Message */}
        <div>
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            SwiftShip Update
          </p>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            {message}
          </p>
        </div>
        
        {/* Live Indicator */}
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-xs text-green-600 font-medium">LIVE</span>
        </div>
      </div>
    </motion.div>
  )
}