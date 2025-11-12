"use client"

import { motion } from 'framer-motion'
import { Truck, Package } from 'lucide-react'

export function ContinuousDeliveryVan() {
  return (
    <div className="fixed bottom-16 left-0 w-full h-20 pointer-events-none z-40 overflow-hidden">
      <motion.div
        animate={{ 
          x: ['-20%', '120%']   // ✅ FIXED
        }}
        transition={{
          duration: 8,
          ease: "linear",
          repeat: Infinity,
          repeatDelay: 3
        }}
        className="absolute bottom-4"
      >
        <div className="flex items-center gap-3">
          {/* Delivery Van */}
          <div className="relative">
            {/* Van Body */}
            <div className="w-16 h-12 bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg shadow-2xl relative overflow-hidden">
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
          <div className="bg-gradient-to-r from-blue-500 to-purple-500 text-white px-4 py-2 rounded-2xl shadow-2xl">
            <div className="flex items-center gap-2">
              <span className="text-lg">🚛</span>
              <span className="font-semibold text-sm whitespace-nowrap">
                SwiftShip Delivery
              </span>
            </div>
            <div className="absolute left-0 top-1/2 transform -translate-x-2 -translate-y-1/2 w-0 h-0 border-t-4 border-b-4 border-r-8 border-transparent border-r-blue-500"></div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
