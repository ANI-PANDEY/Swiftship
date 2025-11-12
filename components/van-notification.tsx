"use client"

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Truck, X } from 'lucide-react'

export function VanNotification() {
  const [showNotification, setShowNotification] = useState(false)

  useEffect(() => {
    const showTimer = setTimeout(() => {
      setShowNotification(true)
    }, 2000) 
    const hideTimer = setTimeout(() => {
      setShowNotification(false)
    }, 6000)
    const repeatTimer = setInterval(() => {
      setShowNotification(true)
      setTimeout(() => setShowNotification(false), 4000)
    }, 10000)
    return () => {
      clearTimeout(showTimer)
      clearTimeout(hideTimer)
      clearInterval(repeatTimer)
    }
  }, [])

  return (
    <AnimatePresence>
      {showNotification && (
        <motion.div
          initial={{ opacity: 0, y: -100, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -100, scale: 0.8 }}
          transition={{ 
            type: "spring", 
            stiffness: 300, 
            damping: 30 
          }}
          className="fixed top-20 right-4 z-50 max-w-sm"
        >
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-blue-700 rounded-full flex items-center justify-center flex-shrink-0">
                <Truck className="w-5 h-5 text-white" />
              </div>
              
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
                  🚚 SwiftShip Delivery
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  A delivery van just passed by! Track your packages in real-time.
                </p>
                
                <div className="flex items-center gap-2 mt-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                    Live Tracking Active
                  </span>
                </div>
              </div>
              
              <button
                onClick={() => setShowNotification(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}