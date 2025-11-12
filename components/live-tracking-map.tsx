"use client"

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MapPin, Navigation, Truck, Clock, RefreshCw } from 'lucide-react'
import { DeliveryVanTracking } from '@/components/animated-delivery-van'

interface Location {
  lat: number
  lng: number
  address?: string
  timestamp?: string
}

interface TrackingData {
  orderId: string
  status: string
  currentLocation: Location
  destination: Location
  estimatedArrival: string
  deliveryAgent?: {
    name: string
    phone: string
    vehicle: string
  }
  route?: Location[]
}

interface LiveTrackingMapProps {
  orderId: string
  className?: string
}

const API_KEY = "377f56cf8b654e26b7471d9025427a55"

export function LiveTrackingMap({ orderId, className = '' }: LiveTrackingMapProps) {
  const [trackingData, setTrackingData] = useState<TrackingData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  // Mock tracking data for demonstration
  const mockTrackingData: TrackingData = {
    orderId: orderId,
    status: 'in_transit',
    currentLocation: {
      lat: 28.6139,
      lng: 77.2090,
      address: 'Connaught Place, New Delhi',
      timestamp: new Date().toISOString()
    },
    destination: {
      lat: 28.5355,
      lng: 77.3910,
      address: 'Noida Sector 62, UP'
    },
    estimatedArrival: new Date(Date.now() + 45 * 60 * 1000).toISOString(), // 45 minutes from now
    deliveryAgent: {
      name: 'Rajesh Kumar',
      phone: '+91-9876543210',
      vehicle: 'DL-01-AB-1234'
    },
    route: [
      { lat: 28.6139, lng: 77.2090 }, // Current
      { lat: 28.6129, lng: 77.2290 },
      { lat: 28.5955, lng: 77.3010 },
      { lat: 28.5755, lng: 77.3510 },
      { lat: 28.5355, lng: 77.3910 }  // Destination
    ]
  }

  const fetchLiveLocation = async () => {
    try {
      setIsLoading(true)
      
      // Simulate API call to get live location
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // In a real implementation, you would call your tracking API here
      // const response = await fetch(`/api/orders/${orderId}/live-location`)
      // const data = await response.json()
      
      // For now, simulate moving location
      const currentTime = Date.now()
      const progress = (currentTime % 300000) / 300000 // 5-minute cycle
      const routeIndex = Math.floor(progress * (mockTrackingData.route?.length || 1))
      
      if (mockTrackingData.route && routeIndex < mockTrackingData.route.length) {
        mockTrackingData.currentLocation = {
          ...mockTrackingData.route[routeIndex],
          address: `Moving towards destination... (${Math.round(progress * 100)}% complete)`,
          timestamp: new Date().toISOString()
        }
      }
      
      setTrackingData(mockTrackingData)
      setLastUpdated(new Date())
      setError(null)
    } catch (err) {
      setError('Failed to fetch live location')
      console.error('Live tracking error:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
    try {
      // Using OpenCage Geocoding API (common format for the provided API key)
      const response = await fetch(
        `https://api.opencagedata.com/geocode/v1/json?q=${lat}+${lng}&key=${API_KEY}&limit=1`
      )
      const data = await response.json()
      
      if (data.results && data.results.length > 0) {
        return data.results[0].formatted
      }
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`
    } catch (error) {
      console.error('Geocoding error:', error)
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`
    }
  }

  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371 // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLng = (lng2 - lng1) * Math.PI / 180
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    return R * c
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'picked_up': return 'bg-blue-500'
      case 'in_transit': return 'bg-yellow-500'
      case 'out_for_delivery': return 'bg-orange-500'
      case 'delivered': return 'bg-green-500'
      default: return 'bg-gray-500'
    }
  }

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

  useEffect(() => {
    fetchLiveLocation()
    
    // Set up auto-refresh every 30 seconds
    intervalRef.current = setInterval(fetchLiveLocation, 30000)
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [orderId])

  useEffect(() => {
    if (trackingData && mapRef.current) {
      // Initialize map (this would be replaced with actual map library)
      initializeMap()
    }
  }, [trackingData])

  const initializeMap = () => {
    if (!trackingData || !mapRef.current) return

    // This is a placeholder for actual map initialization
    // In a real implementation, you would use Google Maps, Mapbox, or similar
    const mapContainer = mapRef.current
    mapContainer.innerHTML = `
      <div class="relative w-full h-full bg-gradient-to-br from-blue-100 to-green-100 dark:from-blue-900/20 dark:to-green-900/20 rounded-lg overflow-hidden">
        <div class="absolute inset-0 flex items-center justify-center">
          <div class="text-center space-y-4">
            <div class="relative">
              <div class="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto animate-pulse">
                <svg class="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd" />
                </svg>
              </div>
              <div class="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full animate-ping"></div>
            </div>
            <div class="space-y-2">
              <p class="font-semibold text-gray-800 dark:text-gray-200">Live Location</p>
              <p class="text-sm text-gray-600 dark:text-gray-400">${trackingData.currentLocation.address}</p>
              <p class="text-xs text-gray-500">Lat: ${trackingData.currentLocation.lat.toFixed(4)}, Lng: ${trackingData.currentLocation.lng.toFixed(4)}</p>
            </div>
          </div>
        </div>
        <div class="absolute bottom-4 left-4 right-4">
          <div class="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg p-3 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-sm font-medium">Distance to destination:</span>
              <span class="text-sm text-blue-600">${calculateDistance(
                trackingData.currentLocation.lat,
                trackingData.currentLocation.lng,
                trackingData.destination.lat,
                trackingData.destination.lng
              ).toFixed(1)} km</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm font-medium">ETA:</span>
              <span class="text-sm text-green-600">${formatTimeRemaining(trackingData.estimatedArrival)}</span>
            </div>
          </div>
        </div>
      </div>
    `
  }

  if (error) {
    return (
      <Card className={`border-red-200 bg-red-50 dark:bg-red-900/20 ${className}`}>
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <MapPin className="h-5 w-5 text-red-600" />
            <div>
              <p className="text-red-700 dark:text-red-400 font-medium">Unable to load live tracking</p>
              <p className="text-red-600 dark:text-red-500 text-sm">{error}</p>
            </div>
          </div>
          <Button 
            onClick={fetchLiveLocation} 
            variant="outline" 
            size="sm" 
            className="mt-4"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Live Status Card */}
      <Card className="glass dark:glass-dark border-0 shadow-xl bg-gradient-to-br from-white/80 to-blue-50/50 dark:from-gray-800/80 dark:to-blue-900/20">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-3">
              <div className="relative animate-float">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center shadow-lg animate-glow">
                  <Truck className="h-5 w-5 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full animate-pulse-ring border-2 border-white"></div>
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full animate-ping"></div>
              </div>
              <div>
                <span className="text-xl font-bold gradient-text">
                  Live Tracking
                </span>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-normal">Real-time updates</p>
              </div>
            </CardTitle>
            <div className="flex items-center gap-3">
              <Badge className={`${getStatusColor(trackingData?.status || '')} text-white px-3 py-1 text-sm font-medium shadow-lg`}>
                {trackingData?.status?.replace('_', ' ').toUpperCase()}
              </Badge>
              <Button
                onClick={fetchLiveLocation}
                variant="ghost"
                size="sm"
                disabled={isLoading}
                className="h-10 w-10 p-0 hover:bg-blue-100 dark:hover:bg-blue-900/20 rounded-full transition-all duration-200"
              >
                <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin text-blue-600' : 'text-gray-600'}`} />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {trackingData && (
            <>
              {/* Current Location */}
              <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-blue-500/10 to-cyan-500/10 dark:from-blue-500/20 dark:to-cyan-500/20 p-4 border border-blue-200/50 dark:border-blue-700/50">
                <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500/10 rounded-full -translate-y-10 translate-x-10"></div>
                <div className="flex items-start gap-4">
                  <div className="relative">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center shadow-lg">
                      <MapPin className="h-6 w-6 text-white" />
                    </div>
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full animate-ping"></div>
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full"></div>
                  </div>
                  <div className="flex-1">
                    <p className="font-bold text-gray-900 dark:text-gray-100 text-lg">Current Location</p>
                    <p className="text-gray-700 dark:text-gray-300 mt-1">
                      {trackingData.currentLocation.address}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <p className="text-xs text-gray-500 font-medium">
                        Updated: {lastUpdated?.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Delivery Agent Info */}
              {trackingData.deliveryAgent && (
                <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-emerald-500/10 to-teal-500/10 dark:from-emerald-500/20 dark:to-teal-500/20 p-4 border border-emerald-200/50 dark:border-emerald-700/50">
                  <div className="absolute top-0 left-0 w-16 h-16 bg-emerald-500/10 rounded-full -translate-y-8 -translate-x-8"></div>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full flex items-center justify-center shadow-lg">
                      <Navigation className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-gray-900 dark:text-gray-100 text-lg">Delivery Agent</p>
                      <p className="text-gray-700 dark:text-gray-300 mt-1 font-medium">
                        {trackingData.deliveryAgent.name}
                      </p>
                      <div className="flex items-center gap-3 mt-2 text-sm text-gray-600 dark:text-gray-400">
                        <span className="bg-white/50 dark:bg-gray-800/50 px-2 py-1 rounded-full">
                          📞 {trackingData.deliveryAgent.phone}
                        </span>
                        <span className="bg-white/50 dark:bg-gray-800/50 px-2 py-1 rounded-full">
                          🚛 {trackingData.deliveryAgent.vehicle}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ETA */}
              <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-orange-500/10 to-red-500/10 dark:from-orange-500/20 dark:to-red-500/20 p-4 border border-orange-200/50 dark:border-orange-700/50">
                <div className="absolute bottom-0 right-0 w-24 h-24 bg-orange-500/10 rounded-full translate-y-12 translate-x-12"></div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center shadow-lg">
                      <Clock className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 dark:text-gray-100 text-lg">Estimated Arrival</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Based on current speed</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
                      {formatTimeRemaining(trackingData.estimatedArrival)}
                    </span>
                    <p className="text-xs text-gray-500 mt-1">remaining</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Interactive Map */}
      <Card className="glass dark:glass-dark border-0 shadow-xl bg-gradient-to-br from-white/80 to-purple-50/50 dark:from-gray-800/80 dark:to-purple-900/20">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-center shadow-lg">
              <MapPin className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold gradient-text">
                Interactive Live Map
              </span>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-normal">Real-time GPS tracking</p>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div 
            ref={mapRef}
            className="h-96 w-full rounded-xl border-2 border-purple-200/50 dark:border-purple-700/50 shadow-inner overflow-hidden relative"
          >
            {isLoading ? (
              <div className="h-full flex items-center justify-center bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20">
                <div className="text-center space-y-4">
                  <div className="relative">
                    <RefreshCw className="h-12 w-12 animate-spin text-purple-600 mx-auto" />
                    <div className="absolute inset-0 h-12 w-12 border-4 border-purple-200 rounded-full animate-pulse mx-auto"></div>
                  </div>
                  <div>
                    <p className="text-purple-700 dark:text-purple-300 font-semibold">Loading live location...</p>
                    <p className="text-sm text-gray-500 mt-1">Connecting to GPS satellites</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-blue-900/20 dark:via-purple-900/20 dark:to-pink-900/20 relative">
                {/* Animated Delivery Van */}
                <div className="absolute top-1/2 left-0 right-0 transform -translate-y-1/2">
                  <DeliveryVanTracking />
                </div>
                
                {/* Map Overlay Info */}
                <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
                  <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">📍 Live Tracking</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">Order: {orderId}</p>
                  </div>
                  
                  {trackingData && (
                    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                        🚛 {trackingData.movement?.speed || 0} km/h
                      </p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">
                        {trackingData.movement?.progress || 0}% Complete
                      </p>
                    </div>
                  )}
                </div>
                
                {/* Bottom Info */}
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1">
                      🎯 Destination: Your Location
                    </p>
                    <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                      <span>Real-time GPS tracking active</span>
                      <span className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        Live
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}