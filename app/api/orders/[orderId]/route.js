import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import jwt from 'jsonwebtoken'

// Mock data for demonstration - replace with actual database calls
const mockOrders = [
  {
    _id: 'order1',
    orderId: 'SW123456',
    customerId: 'user1',
    recipient: { name: 'John Doe', phone: '+91-9876543210' },
    sender: { name: 'Demo User', phone: '+91-9876543211' },
    status: 'delivered',
    pricing: { total: 450, base: 200, distance: 150, weight: 100 },
    createdAt: new Date('2024-01-15').toISOString(),
    delivery: { 
      type: 'standard',
      estimatedDate: new Date('2024-01-18').toISOString()
    },
    tracking: {
      estimatedDelivery: new Date('2024-01-18').toISOString(),
      timeline: [
        {
          status: 'pending',
          title: 'Order Placed',
          description: 'Your order has been placed and is being processed',
          timestamp: new Date('2024-01-15T10:00:00Z').toISOString(),
          location: 'Mumbai'
        },
        {
          status: 'confirmed',
          title: 'Order Confirmed',
          description: 'Your order has been confirmed and assigned to a delivery agent',
          timestamp: new Date('2024-01-15T12:00:00Z').toISOString(),
          location: 'Mumbai'
        },
        {
          status: 'picked_up',
          title: 'Package Picked Up',
          description: 'Package has been picked up from sender',
          timestamp: new Date('2024-01-16T09:00:00Z').toISOString(),
          location: 'Mumbai'
        },
        {
          status: 'delivered',
          title: 'Delivered',
          description: 'Package has been successfully delivered',
          timestamp: new Date('2024-01-17T15:30:00Z').toISOString(),
          location: 'Delhi'
        }
      ]
    },
    package: {
      description: 'Documents',
      weight: 0.5
    }
  },
  {
    _id: 'order2',
    orderId: 'SW123457',
    customerId: 'user1',
    recipient: { name: 'Jane Smith', phone: '+91-9876543212' },
    sender: { name: 'Demo User', phone: '+91-9876543211' },
    status: 'in_transit',
    pricing: { total: 800, base: 300, distance: 400, weight: 100 },
    createdAt: new Date('2024-01-20').toISOString(),
    delivery: { 
      type: 'express',
      estimatedDate: new Date('2024-01-22').toISOString()
    },
    tracking: {
      estimatedDelivery: new Date('2024-01-22').toISOString(),
      timeline: [
        {
          status: 'pending',
          title: 'Order Placed',
          description: 'Your order has been placed and is being processed',
          timestamp: new Date('2024-01-20T10:00:00Z').toISOString(),
          location: 'Bangalore'
        },
        {
          status: 'confirmed',
          title: 'Order Confirmed',
          description: 'Your order has been confirmed and assigned to a delivery agent',
          timestamp: new Date('2024-01-20T11:00:00Z').toISOString(),
          location: 'Bangalore'
        },
        {
          status: 'picked_up',
          title: 'Package Picked Up',
          description: 'Package has been picked up from sender',
          timestamp: new Date('2024-01-20T14:00:00Z').toISOString(),
          location: 'Bangalore'
        },
        {
          status: 'in_transit',
          title: 'In Transit',
          description: 'Package is on the way to destination',
          timestamp: new Date('2024-01-21T08:00:00Z').toISOString(),
          location: 'Chennai Hub'
        }
      ]
    },
    package: {
      description: 'Electronics',
      weight: 2.5
    }
  }
]

// Helper function to get status text
function getStatusText(status) {
  const statusMap = {
    'pending': 'Order Placed',
    'confirmed': 'Order Confirmed',
    'picked_up': 'Package Picked Up',
    'in_transit': 'In Transit',
    'out_for_delivery': 'Out for Delivery',
    'delivered': 'Delivered',
    'cancelled': 'Cancelled',
    'failed': 'Delivery Failed'
  }
  return statusMap[status] || status
}

// Helper function to calculate time remaining
function calculateTimeRemaining(estimatedDate) {
  if (!estimatedDate) return null
  
  const now = new Date()
  const estimated = new Date(estimatedDate)
  const diffMs = estimated.getTime() - now.getTime()
  
  if (diffMs <= 0) return 'Overdue'
  
  const hours = Math.floor(diffMs / (1000 * 60 * 60))
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
  
  if (hours > 24) {
    const days = Math.floor(hours / 24)
    return `${days} day${days > 1 ? 's' : ''}`
  } else if (hours > 0) {
    return `${hours}h ${minutes}m`
  } else {
    return `${minutes}m`
  }
}

export async function GET(request, { params }) {
  try {
    const { orderId } = params

    // Get session or token from headers
    const session = await getServerSession()
    const authHeader = request.headers.get('authorization')
    const token = authHeader && authHeader.split(' ')[1]

    let userId = null
    
    if (session?.user?.userId) {
      userId = session.user.userId
    } else if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret')
        userId = decoded.userId
      } catch (error) {
        console.log('Token verification failed:', error.message)
      }
    }

    // Find order by orderId or _id
    const order = mockOrders.find(o => 
      o.orderId === orderId || o._id === orderId
    )

    if (!order) {
      return NextResponse.json(
        {
          success: false,
          message: 'Order not found'
        },
        { status: 404 }
      )
    }

    // Calculate additional details
    const currentTime = new Date()
    const isDelivered = order.status === 'delivered'
    const isInProgress = ['confirmed', 'picked_up', 'in_transit', 'out_for_delivery'].includes(order.status)
    
    // Prepare comprehensive response
    const orderDetails = {
      ...order,
      orderSummary: {
        orderId: order.orderId,
        status: order.status,
        statusText: getStatusText(order.status),
        totalAmount: order.pricing?.total || 0,
        serviceType: order.delivery?.type || 'standard',
        estimatedDelivery: order.delivery?.estimatedDate || order.tracking?.estimatedDelivery,
        trackingId: order.orderId,
        isDelivered,
        isInProgress,
        canCancel: ['pending', 'confirmed'].includes(order.status),
        timeRemaining: isInProgress ? calculateTimeRemaining(order.delivery?.estimatedDate) : null
      },
      trackingUrl: `${process.env.NEXTAUTH_URL}/track/${order.orderId}`,
      customerSupport: {
        phone: "+91-8000-123-456",
        email: "support@swiftship.com",
        whatsapp: "+91-8000-123-456"
      }
    }

    return NextResponse.json({
      success: true,
      data: { order: orderDetails },
      message: "Order details retrieved successfully"
    })

  } catch (error) {
    console.error('Get order error:', error)
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to get order',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}

export async function PATCH(request, { params }) {
  try {
    const { orderId } = params
    const body = await request.json()

    // Get session or token from headers
    const session = await getServerSession()
    const authHeader = request.headers.get('authorization')
    const token = authHeader && authHeader.split(' ')[1]

    let userId = null
    
    if (session?.user?.userId) {
      userId = session.user.userId
    } else if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret')
        userId = decoded.userId
      } catch (error) {
        return NextResponse.json(
          {
            success: false,
            message: 'Authentication required'
          },
          { status: 401 }
        )
      }
    } else {
      return NextResponse.json(
        {
          success: false,
          message: 'Authentication required'
        },
        { status: 401 }
      )
    }

    // Find order
    const orderIndex = mockOrders.findIndex(o => 
      (o.orderId === orderId || o._id === orderId) && o.customerId === userId
    )

    if (orderIndex === -1) {
      return NextResponse.json(
        {
          success: false,
          message: 'Order not found'
        },
        { status: 404 }
      )
    }

    const order = mockOrders[orderIndex]

    // Handle cancellation
    if (body.action === 'cancel') {
      if (!body.reason) {
        return NextResponse.json(
          {
            success: false,
            message: 'Cancellation reason is required'
          },
          { status: 400 }
        )
      }

      // Check if order can be cancelled
      if (['delivered', 'cancelled'].includes(order.status)) {
        return NextResponse.json(
          {
            success: false,
            message: 'Order cannot be cancelled'
          },
          { status: 400 }
        )
      }

      // Update order
      order.status = 'cancelled'
      order.cancellation = {
        reason: body.reason,
        cancelledBy: userId,
        cancelledAt: new Date().toISOString(),
        refundAmount: order.pricing?.total || 0
      }

      mockOrders[orderIndex] = order

      return NextResponse.json({
        success: true,
        message: 'Order cancelled successfully',
        data: { order }
      })
    }

    return NextResponse.json(
      {
        success: false,
        message: 'Invalid action'
      },
      { status: 400 }
    )

  } catch (error) {
    console.error('Update order error:', error)
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to update order',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}