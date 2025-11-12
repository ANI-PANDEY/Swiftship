"use client"

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Truck } from 'lucide-react'

export function InstantDeliveryVan() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    // Show immediately when component mounts
    setShow(true)
    
    // Restart every 6 seconds
    const interval = setInterval(() => {
      setShow(false)
      setTimeout(() => setShow(true), 500)
    }, 6000)

    return () => clearInterval(interval)
  }, [])

  if (!show) return null

  return (
    <motion.div
      initial={{ x: '-150px' }}
      animate={{ x: 'calc(100vw + 150px)' }}
      transition={{
        duration: 4,
        ease: "linear"
      }}
      className="fixed bottom-24 left-0 z-50 pointer-events-none"
    >
      <div className="flex items-center gap-3">
        {/* Simple Van */}
        <div className="w-14 h-10 bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg shadow-xl relative">
          <div className="absolute inset-0 flex items-center justify-center">
            <Truck className="w-6 h-6 text-white" />
          </div>
          
          {/* Wheels */}
          <div className="absolute bottom-0 left-2 w-2 h-2 bg-gray-800 rounded-full"></div>
          <div className="absolute bottom-0 right-2 w-2 h-2 bg-gray-800 rounded-full"></div>
          
          {/* Speed effect */}
          <motion.div
            animate={{ x: [0, -20, 0] }}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="absolute -left-3 top-1/2 transform -translate-y-1/2"
          >
            <div className="w-1 h-1 bg-blue-300 rounded-full opacity-60"></div>
          </motion.div>
        </div>

        {/* Message */}
        <div className="bg-white dark:bg-gray-800 px-3 py-2 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
          <span className="text-sm font-semibold text-blue-600">🚚 Fast Delivery!</span>
        </div>
      </div>
    </motion.div>
  )
}