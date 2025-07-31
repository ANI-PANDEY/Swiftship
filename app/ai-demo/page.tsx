"use client"

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AIChatToggle } from '@/components/ai-chat-toggle'
import { useAIChat } from '@/hooks/use-ai-chat'
import { 
  Bot, 
  MessageSquare, 
  Package, 
  Calculator, 
  Truck, 
  Phone,
  CheckCircle,
  Clock,
  MapPin
} from 'lucide-react'

export default function AIDemoPage() {
  const { openChat } = useAIChat()
  const [demoMessages] = useState([
    {
      id: 1,
      user: "Track my order SW123ABC456",
      ai: "🔍 **Tracking Order SW123ABC456**\n\n**Status:** In Transit 🚛\n**Estimated Delivery:** Tomorrow by 6 PM\n**Current Location:** Distribution Center, Mumbai\n\n**Recent Updates:**\n• Package picked up - 2 hours ago\n• In transit to Mumbai - 1 hour ago",
      type: "tracking"
    },
    {
      id: 2,
      user: "What's the price to send a 2kg package from Delhi to Mumbai?",
      ai: "💰 **Pricing Estimate**\n\n**Package:** 2kg general item\n**Route:** Delhi → Mumbai\n**Service:** STANDARD\n\n**Breakdown:**\n• Base Price: ₹80\n• Weight Charge: ₹40\n• Distance Charge: ₹30\n• Tax: ₹15\n\n**Total: ₹165**",
      type: "pricing"
    },
    {
      id: 3,
      user: "I want to book a delivery",
      ai: "📋 **Book Your Delivery**\n\nI'll help you book a delivery! Here's what I need:\n\n**Sender Information:**\n• Name, phone, and email\n• Complete pickup address\n\n**Recipient Information:**\n• Name and phone number\n• Complete delivery address\n\n**Package Details:**\n• Description and weight\n• Dimensions (if large)\n• Special handling requirements",
      type: "booking"
    }
  ])

  const features = [
    {
      icon: Package,
      title: "Order Tracking",
      description: "Real-time tracking updates for all your deliveries",
      color: "bg-blue-500"
    },
    {
      icon: Calculator,
      title: "Instant Pricing",
      description: "Get accurate pricing quotes in seconds",
      color: "bg-green-500"
    },
    {
      icon: Truck,
      title: "Booking Assistant",
      description: "Step-by-step guidance for booking deliveries",
      color: "bg-purple-500"
    },
    {
      icon: Phone,
      title: "24/7 Support",
      description: "Round-the-clock customer assistance",
      color: "bg-orange-500"
    }
  ]

  const quickActions = [
    { label: "Track Order", message: "Track my order SW123ABC456", icon: Package },
    { label: "Get Pricing", message: "What's the price to send a 2kg package from Delhi to Mumbai?", icon: Calculator },
    { label: "Book Delivery", message: "I want to book a delivery", icon: Truck },
    { label: "Get Help", message: "I need help with my order", icon: Phone }
  ]

  const handleQuickAction = (message: string) => {
    openChat()
    // In a real implementation, you'd send this message to the chat
    console.log('Quick action:', message)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-full p-3">
              <Bot className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            SwiftShip AI Assistant
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 max-w-3xl mx-auto">
            Experience our intelligent customer service AI that can help you track orders, 
            get pricing quotes, book deliveries, and answer all your questions instantly.
          </p>
          <div className="mt-8">
            <AIChatToggle 
              size="lg" 
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            />
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {features.map((feature, index) => (
            <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardContent className="p-6 text-center">
                <div className={`inline-flex items-center justify-center w-12 h-12 ${feature.color} rounded-lg mb-4`}>
                  <feature.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Actions */}
        <Card className="mb-12 border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-center">Try These Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {quickActions.map((action, index) => (
                <Button
                  key={index}
                  variant="outline"
                  className="h-auto p-4 flex flex-col items-center space-y-2 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                  onClick={() => handleQuickAction(action.message)}
                >
                  <action.icon className="h-6 w-6 text-blue-600" />
                  <span className="text-sm font-medium">{action.label}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Demo Conversations */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-8">
            See AI Assistant in Action
          </h2>
          <div className="grid lg:grid-cols-3 gap-6">
            {demoMessages.map((demo) => (
              <Card key={demo.id} className="border-0 shadow-lg">
                <CardHeader className="pb-3">
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary" className="capitalize">
                      {demo.type}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* User Message */}
                  <div className="flex justify-end">
                    <div className="bg-blue-600 text-white rounded-lg px-3 py-2 max-w-[80%]">
                      <p className="text-sm">{demo.user}</p>
                    </div>
                  </div>
                  
                  {/* AI Response */}
                  <div className="flex justify-start">
                    <div className="bg-gray-100 dark:bg-gray-800 rounded-lg px-3 py-2 max-w-[80%]">
                      <div className="text-sm whitespace-pre-line text-gray-900 dark:text-gray-100">
                        {demo.ai}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card className="border-0 shadow-lg text-center">
            <CardContent className="p-6">
              <div className="text-3xl font-bold text-blue-600 mb-2">24/7</div>
              <p className="text-gray-600 dark:text-gray-400">Available Support</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg text-center">
            <CardContent className="p-6">
              <div className="text-3xl font-bold text-green-600 mb-2">&lt;2s</div>
              <p className="text-gray-600 dark:text-gray-400">Average Response Time</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg text-center">
            <CardContent className="p-6">
              <div className="text-3xl font-bold text-purple-600 mb-2">95%</div>
              <p className="text-gray-600 dark:text-gray-400">Query Resolution Rate</p>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Features */}
        <Card className="mb-12 border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-center">🚀 Enhanced Multi-Action Support</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-3 text-green-600">✅ What's New:</h4>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                    Multiple actions can be selected simultaneously
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                    Message queue system for efficient processing
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                    Visual feedback for action states
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                    Input field never gets disabled
                  </li>
                  <li className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                    Queue management controls
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-3 text-blue-600">🎯 How It Works:</h4>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start">
                    <span className="bg-blue-100 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs mr-2 mt-0.5">1</span>
                    Click multiple suggested actions
                  </li>
                  <li className="flex items-start">
                    <span className="bg-blue-100 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs mr-2 mt-0.5">2</span>
                    Actions are queued and processed in order
                  </li>
                  <li className="flex items-start">
                    <span className="bg-blue-100 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs mr-2 mt-0.5">3</span>
                    Continue typing while actions process
                  </li>
                  <li className="flex items-start">
                    <span className="bg-blue-100 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs mr-2 mt-0.5">4</span>
                    Clear selections or queue anytime
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* CTA */}
        <Card className="border-0 shadow-lg bg-gradient-to-r from-blue-600 to-purple-600 text-white">
          <CardContent className="p-8 text-center">
            <h3 className="text-2xl font-bold mb-4">Ready to Experience Enhanced AI Support?</h3>
            <p className="text-blue-100 mb-6 max-w-2xl mx-auto">
              Try the new multi-action support! Click multiple suggested actions, queue messages, 
              and experience seamless interaction with our AI assistant.
            </p>
            <Button 
              size="lg" 
              variant="secondary"
              onClick={openChat}
              className="bg-white text-blue-600 hover:bg-gray-100"
            >
              <MessageSquare className="h-5 w-5 mr-2" />
              Try Enhanced Chat Now
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}