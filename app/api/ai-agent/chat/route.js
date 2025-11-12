import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'

const mockResponses = [
  "Hello! I'm your SwiftShip AI assistant. How can I help you with your delivery today?",
  "I can help you track your orders, get pricing information, or answer questions about our services.",
  "For order tracking, please provide your order ID (e.g., SW123456).",
  "Our delivery services include standard (3-5 days), express (1-2 days), same-day, and urgent (2-6 hours).",
  "I'm here to assist you with any questions about SwiftShip courier services!"
  

]

export async function POST(request) {
  try {
    const body = await request.json()
    const { message, conversationId } = body

    // Basic validation
    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        {
          success: false,
          message: 'Message is required'
        },
        { status: 400 }
      )
    }
    const session = await getServerSession()
    await new Promise(resolve => setTimeout(resolve, 1000))
    let response = mockResponses[0]
    let messageType = 'text'
    let suggestedActions = []
    let data = null
    
    if (message.toLowerCase().includes('cancel') && (message.toLowerCase().includes('order') || message.toLowerCase().includes('sw'))) {
      response = "I can help you cancel your order. Please note that:\n\n• Orders can only be cancelled if they haven't been picked up yet\n• You'll receive a full refund for cancelled orders\n• Cancellation may take 3-5 business days to process\n\nTo proceed with cancellation, please provide your order ID or click the button below to cancel your most recent order."
      messageType = 'order_action'
      suggestedActions = [
        {
          type: 'cancel_order',
          label: 'Cancel Recent Order',
          orderId: 'SW123457', 
          variant: 'destructive'
        }
      ]
      data = {
        action: 'cancel_order',
        instructions: [
          "Verify your order details",
          "Confirm cancellation reason",
          "Process refund if applicable"
        ]
      }
    } else if (message.toLowerCase().includes('track') || message.toLowerCase().includes('order')) {
      response = "I can help you track your order! Please provide your order ID (format: SW followed by 6 characters, e.g., SW123456)."
      suggestedActions = [
        {
          type: 'track_order',
          label: 'Track Recent Order',
          orderId: 'SW123457'
        }
      ]
    } else if (message.toLowerCase().includes('price') || message.toLowerCase().includes('cost')) {
      response = "Our pricing depends on distance, weight, and delivery speed. Standard delivery starts from ₹200. Would you like me to calculate a quote for you?"
      suggestedActions = [
        {
          type: 'get_quote',
          label: 'Get Price Quote'
        }
      ]
    } else if (message.toLowerCase().includes('location') || message.toLowerCase().includes('where is my')) {
      response = "I can show you the live location of your delivery! Our drivers are equipped with GPS tracking so you can see exactly where your package is in real-time."
      messageType = 'location_info'
      suggestedActions = [
        {
          type: 'show_live_map',
          label: 'Show Live Location',
          orderId: 'SW123457'
        },
        {
          type: 'track_order',
          label: 'Full Tracking Details',
          orderId: 'SW123457'
        }
      ]
    } else if (message.toLowerCase().includes('sw') && message.length > 5) {
      // Extract order ID from message
      const orderIdMatch = message.match(/SW[A-Z0-9]{6}/i)
      const orderId = orderIdMatch ? orderIdMatch[0].toUpperCase() : 'SW123456'
      
      response = `I found your order ${orderId}! Your package is currently in transit and expected to arrive tomorrow by 6 PM. You can track real-time updates and see live location on our tracking page.`
      messageType = 'order_info'
      suggestedActions = [
        {
          type: 'show_live_map',
          label: 'Show Live Location',
          orderId: orderId
        },
        {
          type: 'track_order',
          label: 'View Full Details',
          orderId: orderId
        },
        {
          type: 'cancel_order',
          label: 'Cancel Order',
          orderId: orderId,
          variant: 'outline'
        }
      ]
    } else if (message.toLowerCase().includes('help')) {
      response = "I can assist you with:\n• Order tracking\n• Pricing information\n• Delivery status updates\n• Order cancellation\n• Service information\n• Customer support\n\nWhat would you like to know?"
      suggestedActions = [
        {
          type: 'track_order',
          label: 'Track Order'
        },
        {
          type: 'cancel_order',
          label: 'Cancel Order',
          variant: 'outline'
        }
      ]
    } else {
      response = mockResponses[Math.floor(Math.random() * mockResponses.length)]
    }

    return NextResponse.json({
      success: true,
      data: {
        response,
        conversationId: conversationId || `conv_${Date.now()}`,
        timestamp: new Date().toISOString(),
        messageType,
        suggestedActions,
        data,
        suggestions: [
          "Track my order",
          "Where is my package?",
          "Cancel my order",
          "Get pricing info",
          "Contact support"
        ]
      }
    })

  } catch (error) {
    console.error('AI Chat API error:', error)
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to process chat message',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}

export async function GET(request) {
  return NextResponse.json({
    success: true,
    message: 'AI Chat API is running',
    endpoints: {
      chat: 'POST /api/ai-agent/chat'
    }
  })
}