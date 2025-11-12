"use client"

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Truck, Package } from 'lucide-react'

interface AnimatedDeliveryVanProps {
  className?: string
  showRoute?: boolean
  speed?: 'slow' | 'normal' | 'fast'
  size?: 'sm' | 'md' | 'lg'
}

export function AnimatedDeliveryVan({ 
  className = '', 
  showRoute = true, 
  speed = 'normal',
  size = 'md'
}: AnimatedDeliveryVanProps) {
  const [isVisible, setIsVisible] = useState(true)
  const [currentStop, setCurrentStop] = useState(0)

  const speedConfig = {
    slow: { duration: 15, delay: 8000 },
    normal: { duration: 10, delay: 6000 },
    fast: { duration: 6, delay: 4000 }
  }

  const sizeConfig = {
    sm: { van: 'w-8 h-6', package: 'w-3 h-3', text: 'text-xs' },
    md: { van: 'w-12 h-8', package: 'w-4 h-4', text: 'text-sm' },
    lg: { van: 'w-16 h-12', package: 'w-6 h-6', text: 'text-base' }
  }

  const deliveryStops = [
    { name: "Warehouse", icon: "🏭", color: "bg-blue-500" },
    { name: "Sorting Center", icon: "📦", color: "bg-orange-500" },
    { name: "Local Hub", icon: "🏢", color: "bg-purple-500" },
    { name: "Your Location", icon: "🏠", color: "bg-green-500" }
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setIsVisible(false)
      setTimeout(() => {
        setCurrentStop((prev) => (prev + 1) % deliveryStops.length)
        setIsVisible(true)
      }, 1000)
    }, speedConfig[speed].delay)

    return () => clearInterval(interval)
  }, [speed])

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{ x: "-100%", opacity: 0 }}
            animate={{ x: ["-100%", "100%"], opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{
              duration: speedConfig[speed].duration,
              ease: "linear",
              opacity: { duration: 0.5 }
            }}
            className="absolute top-1/2 transform -translate-y-1/2 z-10"
          >
            {/* Delivery Van */}
            <div className="relative flex items-center">

              {/* Van Body */}
              <div className={`${sizeConfig[size].van} bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg shadow-lg relative overflow-hidden`}>
                <div className="absolute inset-0 bg-gradient-to-b from-blue-500/20 to-transparent"></div>
                <div className="absolute top-1 left-1 w-2 h-1 bg-white/30 rounded-sm"></div>
                <div className="absolute bottom-1 left-1 w-1 h-1 bg-white/50 rounded-full"></div>
                <div className="absolute bottom-1 right-1 w-1 h-1 bg-white/50 rounded-full"></div>

                <div className="absolute inset-0 flex items-center justify-center">
                  <Truck className="w-1/2 h-1/2 text-white" />
                </div>

                <motion.div
                  animate={{ x: [0, -20, 0] }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                  className="absolute -left-2 top-1/2 transform -translate-y-1/2"
                >
                  <div className="flex space-x-1">
                    <div className="w-1 h-0.5 bg-blue-300 opacity-60"></div>
                    <div className="w-1 h-0.5 bg-blue-300 opacity-40"></div>
                    <div className="w-1 h-0.5 bg-blue-300 opacity-20"></div>
                  </div>
                </motion.div>
              </div>

              {/* Package Floating */}
              <motion.div
                animate={{ y: [0, -4, 0], rotate: [0, 2, -2, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className={`ml-2 ${sizeConfig[size].package} bg-gradient-to-r from-orange-500 to-red-500 rounded shadow-lg flex items-center justify-center`}
              >
                <Package className="w-1/2 h-1/2 text-white" />
              </motion.div>

              {/* Info Bubble */}
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 1, duration: 0.3 }}
                className={`ml-3 bg-white dark:bg-gray-800 rounded-lg shadow-lg px-2 py-1 ${sizeConfig[size].text} whitespace-nowrap border border-gray-200 dark:border-gray-700`}
              >
                <div className="flex items-center gap-1">
                  <span className="text-lg">{deliveryStops[currentStop].icon}</span>
                  <span className="font-medium text-gray-800 dark:text-gray-200">
                    → {deliveryStops[currentStop].name}
                  </span>
                </div>

                <div className="absolute left-0 top-1/2 transform -translate-x-1 -translate-y-1/2 w-0 h-0 border-t-2 border-b-2 border-r-4 border-transparent border-r-white dark:border-r-gray-800"></div>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Route Path */}
      {showRoute && (
        <div className="absolute top-1/2 left-0 right-0 transform -translate-y-1/2 h-1">
          <div className="w-full h-0.5 border-t-2 border-dashed border-gray-300 dark:border-gray-600 opacity-50"></div>

          <div className="absolute inset-0 flex justify-between items-center px-4">
            {deliveryStops.map((stop, index) => (
              <motion.div
                key={index}
                initial={{ scale: 0 }}
                animate={{ 
                  scale: currentStop === index ? 1.2 : 1,
                  opacity: currentStop >= index ? 1 : 0.3
                }}
                transition={{ duration: 0.3 }}
                className={`w-3 h-3 rounded-full ${stop.color} shadow-lg border-2 border-white dark:border-gray-800 relative`}
              >
                {currentStop === index && (
                  <motion.div
                    animate={{ scale: [1, 1.5, 1], opacity: [1, 0, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className={`absolute inset-0 rounded-full ${stop.color} opacity-50`}
                  />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function DeliveryVanHero() {
  return <AnimatedDeliveryVan className="h-32 mb-8" showRoute speed="normal" size="lg" />
}

export function DeliveryVanMini() {
  return <AnimatedDeliveryVan className="h-16" showRoute={false} speed="fast" size="sm" />
}

export function DeliveryVanTracking() {
  return <AnimatedDeliveryVan className="h-24" showRoute speed="slow" size="md" />
}
