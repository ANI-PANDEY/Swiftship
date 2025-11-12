"use client"

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  MapPin, 
  Truck, 
  Navigation, 
  Clock, 
  Zap, 
  Smartphone, 
  Bell,
  Eye,
  MessageSquare,
  ExternalLink
} from 'lucide-react'
import { DeliveryVanHero } from '@/components/animated-delivery-van'

export function TrackingShowcase() {
  const [activeFeature, setActiveFeature] = useState(0)

  const features = [
    {
      icon: <MapPin className="h-6 w-6" />,
      title: "Real-Time GPS Tracking",
      description: "Live location updates every 30 seconds with precise coordinates",
      color: "from-blue-500 to-cyan-500",
      demo: "📍 28.6139, 77.2090"
    },
    {
      icon: <MessageSquare className="h-6 w-6" />,
      title: "AI-Powered Chat Assistant",
      description: "Smart chatbot with embedded live maps and instant responses",
      color: "from-purple-500 to-pink-500",
      demo: "🤖 \"Where is my package?\""
    },
    {
      icon: <Bell className="h-6 w-6" />,
      title: "Smart Notifications",
      description: "Proactive alerts for location changes and delivery updates",
      color: "from-orange-500 to-red-500",
      demo: "🔔 Package approaching!"
    },
    {
      icon: <Eye className="h-6 w-6" />,
      title: "Interactive Maps",
      description: "Beautiful, responsive maps with progress visualization",
      color: "from-green-500 to-emerald-500",
      demo: "🗺️ Full-screen tracking"
    }
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % features.length)
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <motion.h1 
          className="text-4xl font-bold gradient-text"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          🚀 Enhanced Live Tracking System
        </motion.h1>
        <motion.p 
          className="text-lg text-gray-600 dark:text-gray-400"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          Real-time location tracking with AI-powered assistance and beautiful UI
        </motion.p>
      </div>

      {/* Animated Delivery Van Hero */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, delay: 0.4 }}
      >
        <DeliveryVanHero />
      </motion.div>

      {/* Feature Showcase */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {features.map((feature, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
          >
            <Card 
              className={`glass-enhanced border-0 cursor-pointer transition-all duration-300 transform hover:scale-105 ${
                activeFeature === index ? 'ring-2 ring-blue-500 shadow-2xl' : 'hover:shadow-xl'
              }`}
              onClick={() => setActiveFeature(index)}
            >
              <CardContent className="p-6 text-center space-y-4">
                <div className={`w-16 h-16 mx-auto rounded-full bg-gradient-to-r ${feature.color} flex items-center justify-center text-white shadow-lg animate-float`}>
                  {feature.icon}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    {feature.description}
                  </p>
                  <Badge className={`bg-gradient-to-r ${feature.color} text-white border-0`}>
                    {feature.demo}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Live Demo Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.5 }}
      >
        <Card className="glass-enhanced border-0 shadow-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center animate-glow">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <span className="gradient-text text-xl">Live System Status</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Status Grid */}
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 dark:from-green-500/20 dark:to-emerald-500/20 rounded-xl p-4 border border-green-200/50 dark:border-green-700/50">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="font-semibold text-green-700 dark:text-green-300">API Status</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">All systems operational</p>
              </div>

              <div className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 dark:from-blue-500/20 dark:to-cyan-500/20 rounded-xl p-4 border border-blue-200/50 dark:border-blue-700/50">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-blue-500 rounded-full animate-bounce"></div>
                  <span className="font-semibold text-blue-700 dark:text-blue-300">GPS Tracking</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Real-time updates active</p>
              </div>

              <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 dark:from-purple-500/20 dark:to-pink-500/20 rounded-xl p-4 border border-purple-200/50 dark:border-purple-700/50">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-purple-500 rounded-full animate-ping"></div>
                  <span className="font-semibold text-purple-700 dark:text-purple-300">AI Assistant</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Ready to help</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-4 justify-center">
              <Button 
                onClick={() => window.open('/track?id=SW123456', '_blank')}
                className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:from-blue-700 hover:via-purple-700 hover:to-pink-700 text-white font-semibold px-6 py-3 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                🗺️ Try Live Tracking
              </Button>
              
              <Button 
                variant="outline"
                onClick={() => {
                  // This would open the AI chat
                  const event = new CustomEvent('openAIChat')
                  window.dispatchEvent(event)
                }}
                className="border-2 border-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 font-semibold px-6 py-3 rounded-lg transition-all duration-200 transform hover:scale-105"
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                💬 Chat with AI
              </Button>
            </div>

            {/* Feature List */}
            <div className="bg-gradient-to-r from-gray-50 to-blue-50 dark:from-gray-800 dark:to-blue-900/20 rounded-xl p-6">
              <h4 className="font-bold text-gray-900 dark:text-gray-100 mb-4 text-center">
                ✨ What's New & Enhanced
              </h4>
              <div className="grid md:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Real-time GPS coordinates</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span>AI chat with embedded maps</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                  <span>Beautiful gradient animations</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                  <span>Smart notification system</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-pink-500 rounded-full"></div>
                  <span>Order cancellation with AI</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-cyan-500 rounded-full"></div>
                  <span>Mobile-responsive design</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}