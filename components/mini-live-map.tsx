"use client"

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MapPin, Navigation, ExternalLink } from 'lucide-react'
import { DeliveryVanMini } from '@/components/animated-delivery-van'

interface MiniLiveMapProps {
  orderId: string
  className?: string
}

export function MiniLiveMap({ orderId, className = '' }: MiniLiveMapProps) {
  const [locationData, setLocationData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchLocation = async () => {
      try {
        const response = await fetch(`/api/orders/${orderId}/live-location`)
        const data = await response.json()
        
        if (data.success) {
          setLocationData(data.data)
        }
      } catch (error) {
        console.error('Failed to fetch location:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchLocation()
    const interval = setInterval(fetchLocation, 30000) // Update every 30 seconds

    return () => clearInterval(interval)
  }, [orderId])

  const formatTimeRemaining = (estimatedArrival: string): string => {
    const now = new Date()
    const arrival = new Date(estimatedArrival)
    const diffMs = arrival.getTime() - now.getTime()
    const diffMins = Math.round(diffMs / (1000 * 60))
    
    if (diffMins <= 0) return 'Arriving now'
    if (diffMins < 60) return `${diffMins} mins`
    
    const hours = Math.floor(diffMins / 60)
    const mins = diffMins % 60
    return `${hours}h ${mins}m`
  }

  if (isLoading) {
    return (
      <Card className={`w-full max-w-sm ${className}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!locationData) {
    return (
      <Card className={`w-full max-w-sm ${className}`}>
        <CardContent className="p-4">
          <div className="text-center text-gray-500">
            <MapPin className="h-8 w-8 mx-auto mb-2" />
            <p className="text-sm">Location not available</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={`w-full max-w-sm shadow-xl bg-gradient-to-br from-white/90 to-blue-50/80 dark:from-gray-800/90 dark:to-blue-900/30 border-0 ${className}`}>
      <CardContent className="p-5 space-y-4">
        {/* Mini Map Visualization */}
        <div className="relative h-36 bg-gradient-to-br from-blue-400/20 via-purple-400/20 to-pink-400/20 dark:from-blue-500/30 dark:via-purple-500/30 dark:to-pink-500/30 rounded-xl overflow-hidden border border-blue-200/50 dark:border-blue-700/50">
          {/* Animated Background */}
          <div className="absolute inset-0">
            <div className="absolute top-2 left-2 w-4 h-4 bg-blue-400/30 rounded-full animate-ping"></div>
            <div className="absolute top-6 right-4 w-3 h-3 bg-purple-400/30 rounded-full animate-ping animation-delay-1000"></div>
            <div className="absolute bottom-4 left-6 w-2 h-2 bg-pink-400/30 rounded-full animate-ping animation-delay-2000"></div>
          </div>
          
          {/* Animated Delivery Van */}
          <div className="absolute top-1/2 left-0 right-0 transform -translate-y-1/2">
            <DeliveryVanMini />
          </div>
          
          {/* GPS Status Indicator */}
          <div className="absolute top-3 right-3">
            <div className="flex items-center gap-2 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-full px-2 py-1">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">GPS</span>
            </div>
          </div>
          
          {/* Enhanced Progress Bar */}
          <div className="absolute bottom-3 left-3 right-3">
            <div className="bg-white/90 dark:bg-gray-800/90 rounded-full h-3 shadow-inner border border-gray-200/50">
              <div 
                className="bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 h-3 rounded-full transition-all duration-1000 shadow-sm relative overflow-hidden"
                style={{ width: `${locationData.movement?.progress || 0}%` }}
              >
                <div className="absolute inset-0 bg-white/30 animate-pulse"></div>
              </div>
            </div>
            <p className="text-xs text-center text-gray-600 dark:text-gray-400 mt-1 font-medium">
              {locationData.movement?.progress || 0}% Complete
            </p>
          </div>
        </div>

        {/* Location Info */}
        <div className="space-y-3">
          <div className="bg-white/60 dark:bg-gray-800/60 rounded-lg p-3 backdrop-blur-sm border border-gray-200/50 dark:border-gray-700/50">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
                <MapPin className="h-4 w-4 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  📍 Current Location
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400 truncate mt-1">
                  {locationData.currentLocation.address}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 dark:from-green-500/20 dark:to-emerald-500/20 rounded-lg p-3 border border-green-200/50 dark:border-green-700/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">ETA</span>
              </div>
              <span className="text-sm font-bold text-green-600 dark:text-green-400">
                {formatTimeRemaining(locationData.estimatedArrival)}
              </span>
            </div>

            <div className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 dark:from-blue-500/20 dark:to-cyan-500/20 rounded-lg p-3 border border-blue-200/50 dark:border-blue-700/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Speed</span>
              </div>
              <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                {locationData.movement?.speed || 0} km/h
              </span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <Button 
          onClick={() => window.open(`/track?id=${orderId}`, '_blank')}
          className="w-full bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:from-blue-700 hover:via-purple-700 hover:to-pink-700 text-white font-semibold py-2.5 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
        >
          <ExternalLink className="h-4 w-4 mr-2" />
          🗺️ View Full Map
        </Button>
      </CardContent>
    </Card>
  )
}