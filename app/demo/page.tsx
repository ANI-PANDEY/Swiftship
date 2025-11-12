"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Navigation } from '@/components/navigation'
import { 
  AnimatedDeliveryVan, 
  DeliveryVanHero, 
  DeliveryVanMini, 
  DeliveryVanTracking 
} from '@/components/animated-delivery-van'
import { TrackingShowcase } from '@/components/tracking-showcase'
import { LiveTrackingMap } from '@/components/live-tracking-map'
import { MiniLiveMap } from '@/components/mini-live-map'
import { LocationNotifications } from '@/components/location-notifications'
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Zap, 
  Eye, 
  Smartphone,
  MapPin,
  Truck
} from 'lucide-react'

export default function DemoPage() {
  const [activeDemo, setActiveDemo] = useState('hero')
  const router = useRouter()

  const demos = [
    {
      id: 'hero',
      title: '🚀 Hero Animation',
      description: 'Large delivery van with route stops',
      component: <DeliveryVanHero />
    },
    {
      id: 'tracking',
      title: '📍 Tracking Animation',
      description: 'Medium van for tracking pages',
      component: <DeliveryVanTracking />
    },
    {
      id: 'mini',
      title: '💬 Mini Animation',
      description: 'Small van for chat interfaces',
      component: <DeliveryVanMini />
    },
    {
      id: 'custom',
      title: '⚙️ Custom Animation',
      description: 'Configurable speed and route',
      component: (
        <AnimatedDeliveryVan 
          className="h-20" 
          showRoute={true} 
          speed="normal" 
          size="md" 
        />
      )
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-purple-900">
      <Navigation />
      
      <div className="container mx-auto px-4 py-8 space-y-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-4"
        >
          <h1 className="text-5xl font-bold gradient-text">
            🚛 Animated Delivery Van Demo
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 max-w-3xl mx-auto">
            Experience our beautiful animated delivery van system with real-time tracking, 
            AI-powered assistance, and stunning visual effects.
          </p>
        </motion.div>

        {/* Demo Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="glass-enhanced border-0 shadow-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center animate-glow">
                  <Play className="h-5 w-5 text-white" />
                </div>
                <span className="gradient-text">Animation Showcase</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {demos.map((demo) => (
                  <Button
                    key={demo.id}
                    onClick={() => setActiveDemo(demo.id)}
                    variant={activeDemo === demo.id ? "default" : "outline"}
                    className={`h-auto p-4 flex flex-col items-center gap-2 transition-all duration-200 ${
                      activeDemo === demo.id 
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg scale-105' 
                        : 'hover:scale-105'
                    }`}
                  >
                    <span className="text-lg">{demo.title}</span>
                    <span className="text-xs opacity-75 text-center">
                      {demo.description}
                    </span>
                  </Button>
                ))}
              </div>

              {/* Active Demo */}
              <div className="bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-800 dark:to-blue-900/20 rounded-xl p-6 min-h-[120px]">
                <motion.div
                  key={activeDemo}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5 }}
                >
                  {demos.find(d => d.id === activeDemo)?.component}
                </motion.div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Feature Grid */}
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Live Tracking Map */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="glass-enhanced border-0 shadow-2xl h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                    <MapPin className="h-4 w-4 text-white" />
                  </div>
                  Live Tracking Map
                </CardTitle>
              </CardHeader>
              <CardContent>
                <LiveTrackingMap orderId="SW123456" />
              </CardContent>
            </Card>
          </motion.div>

          {/* Mini Live Map */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.6 }}
          >
            <Card className="glass-enhanced border-0 shadow-2xl h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                    <Smartphone className="h-4 w-4 text-white" />
                  </div>
                  Mini Chat Map
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-center">
                <MiniLiveMap orderId="SW123457" />
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Full Showcase */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
        >
          <TrackingShowcase />
        </motion.div>

        {/* Features List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
        >
          <Card className="glass-enhanced border-0 shadow-2xl">
            <CardHeader>
              <CardTitle className="text-center gradient-text text-2xl">
                ✨ Animation Features
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="text-center space-y-3">
                  <div className="w-16 h-16 mx-auto bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center">
                    <Truck className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100">
                    Realistic Van Movement
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Smooth linear movement with bounce effects and speed lines
                  </p>
                </div>

                <div className="text-center space-y-3">
                  <div className="w-16 h-16 mx-auto bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                    <MapPin className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100">
                    Route Visualization
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Interactive route stops with progress indicators
                  </p>
                </div>

                <div className="text-center space-y-3">
                  <div className="w-16 h-16 mx-auto bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                    <Zap className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100">
                    Dynamic Messages
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Context-aware delivery status messages
                  </p>
                </div>

                <div className="text-center space-y-3">
                  <div className="w-16 h-16 mx-auto bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center">
                    <Eye className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100">
                    Visual Effects
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Dust trails, floating packages, and GPS signals
                  </p>
                </div>

                <div className="text-center space-y-3">
                  <div className="w-16 h-16 mx-auto bg-gradient-to-r from-pink-500 to-rose-500 rounded-full flex items-center justify-center">
                    <RotateCcw className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100">
                    Continuous Loop
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Seamless animation cycles with smart timing
                  </p>
                </div>

                <div className="text-center space-y-3">
                  <div className="w-16 h-16 mx-auto bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full flex items-center justify-center">
                    <Smartphone className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100">
                    Responsive Design
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Adapts to different screen sizes and contexts
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Call to Action */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
          className="text-center space-y-6"
        >
          <h2 className="text-3xl font-bold gradient-text">
            Ready to Experience Live Tracking?
          </h2>
          <div className="flex flex-wrap gap-4 justify-center">
            <Button
              onClick={() => router.push('/track?id=SW123456')}
              className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:from-blue-700 hover:via-purple-700 hover:to-pink-700 text-white font-semibold px-8 py-3 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
            >
              🗺️ Try Live Tracking
            </Button>

            <Button
              variant="outline"
              onClick={() => router.push('/')}
              className="border-2 border-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 font-semibold px-8 py-3 rounded-lg transition-all duration-200 transform hover:scale-105"
            >
              🏠 Back to Home
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  )
}