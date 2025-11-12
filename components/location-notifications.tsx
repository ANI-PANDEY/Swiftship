"use client"

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MapPin, Truck, Clock, X, Bell } from 'lucide-react'

interface LocationNotification {
  id: string
  orderId: string
  type: 'location_update' | 'eta_change' | 'delivery_approaching' | 'delivery_arrived'
  title: string
  message: string
  timestamp: Date
  location?: {
    lat: number
    lng: number
    address: string
  }
  eta?: string
}

interface LocationNotificationsProps {
  orderId?: string
  className?: string
}

export function LocationNotifications({ orderId, className = '' }: LocationNotificationsProps) {
  const [notifications, setNotifications] = useState<LocationNotification[]>([])
  const [isVisible, setIsVisible] = useState(false)

  // Mock notifications for demonstration
  const mockNotifications: LocationNotification[] = [
    {
      id: '1',
      orderId: 'SW123456',
      type: 'location_update',
      title: 'Package Location Updated',
      message: 'Your package is now at Connaught Place, New Delhi',
      timestamp: new Date(Date.now() - 2 * 60 * 1000), // 2 minutes ago
      location: {
        lat: 28.6139,
        lng: 77.2090,
        address: 'Connaught Place, New Delhi'
      }
    },
    {
      id: '2',
      orderId: 'SW123456',
      type: 'eta_change',
      title: 'Delivery Time Updated',
      message: 'Your package will arrive 15 minutes earlier than expected',
      timestamp: new Date(Date.now() - 5 * 60 * 1000), // 5 minutes ago
      eta: '2:30 PM'
    },
    {
      id: '3',
      orderId: 'SW123456',
      type: 'delivery_approaching',
      title: 'Delivery Approaching',
      message: 'Your delivery agent is 5 minutes away from your location',
      timestamp: new Date(Date.now() - 1 * 60 * 1000), // 1 minute ago
      eta: '2:15 PM'
    }
  ]

  useEffect(() => {
    // Simulate receiving notifications
    const timer = setTimeout(() => {
      setNotifications(mockNotifications)
      setIsVisible(true)
    }, 2000)

    return () => clearTimeout(timer)
  }, [])

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'location_update': return <MapPin className="h-4 w-4" />
      case 'eta_change': return <Clock className="h-4 w-4" />
      case 'delivery_approaching': return <Truck className="h-4 w-4" />
      case 'delivery_arrived': return <Bell className="h-4 w-4" />
      default: return <Bell className="h-4 w-4" />
    }
  }

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'location_update': return 'bg-blue-500'
      case 'eta_change': return 'bg-orange-500'
      case 'delivery_approaching': return 'bg-green-500'
      case 'delivery_arrived': return 'bg-purple-500'
      default: return 'bg-gray-500'
    }
  }

  const formatTimeAgo = (timestamp: Date): string => {
    const now = new Date()
    const diffMs = now.getTime() - timestamp.getTime()
    const diffMins = Math.floor(diffMs / (1000 * 60))
    
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    
    const diffDays = Math.floor(diffHours / 24)
    return `${diffDays}d ago`
  }

  if (!isVisible || notifications.length === 0) {
    return null
  }

  return (
    <div className={`fixed top-20 right-4 z-40 space-y-2 max-w-sm ${className}`}>
      <AnimatePresence>
        {notifications.map((notification) => (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, x: 300, scale: 0.8 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 300, scale: 0.8 }}
            transition={{ duration: 0.3, type: "spring", stiffness: 100 }}
          >
            <Card className="glass dark:glass-dark border-0 shadow-2xl bg-gradient-to-r from-white/95 to-blue-50/90 dark:from-gray-800/95 dark:to-blue-900/30 backdrop-blur-md">
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="relative">
                    <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${getNotificationColor(notification.type)} text-white shadow-lg`}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-white rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    </div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-gray-900 dark:text-gray-100">
                          {notification.title}
                        </p>
                        <p className="text-sm text-gray-700 dark:text-gray-300 mt-1 leading-relaxed">
                          {notification.message}
                        </p>
                        
                        <div className="flex items-center gap-3 mt-3">
                          <Badge className="bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs px-2 py-1 font-medium">
                            📦 {notification.orderId}
                          </Badge>
                          <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                            <span className="text-xs text-gray-500 font-medium">
                              {formatTimeAgo(notification.timestamp)}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <Button
                        onClick={() => removeNotification(notification.id)}
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-all duration-200"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}