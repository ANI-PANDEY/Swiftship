import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import jwt from 'jsonwebtoken'
import connectToDatabase from '@/lib/mongodb'
import Order from '@/models/Order'

// Mock data for demonstration - replace with actual database calls
const mockOrders = [
  {
    _id: 'order1',
    orderId: 'SW123456',
    customerId: 'user1',
    recipient: { name: 'John Doe' },
    status: 'delivered',
    pricing: { total: 450 },
    createdAt: new Date('2024-01-15').toISOString(),
    delivery: { type: 'standard' }
  },
  {
    _id: 'order2',
    orderId: 'SW123457',
    customerId: 'user1',
    recipient: { name: 'Jane Smith' },
    status: 'in_transit',
    pricing: { total: 800 },
    createdAt: new Date('2024-01-20').toISOString(),
    delivery: { type: 'express' }
  },
  {
    _id: 'order3',
    orderId: 'SW123458',
    customerId: 'user1',
    recipient: { name: 'Bob Johnson' },
    status: 'pending',
    pricing: { total: 320 },
    createdAt: new Date('2024-01-22').toISOString(),
    delivery: { type: 'standard' }
  }
]

export async function GET(request) {
  try {
    // Get session or token from headers
    const session = await getServerSession()
    const authHeader = request.headers.get('authorization')
    const token = authHeader && authHeader.split(' ')[1]

    // For demo purposes, allow requests without authentication
    // In production, you should enforce authentication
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

    // Parse query parameters
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page')) || 1
    const limit = parseInt(searchParams.get('limit')) || 10
    const status = searchParams.get('status')

    // Filter orders by status if provided
    let filteredOrders = mockOrders
    if (status) {
      filteredOrders = mockOrders.filter(order => order.status === status)
    }

    // Apply pagination
    const skip = (page - 1) * limit
    const paginatedOrders = filteredOrders.slice(skip, skip + limit)
    const total = filteredOrders.length

    return NextResponse.json({
      success: true,
      data: {
        orders: paginatedOrders,
        total,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    })

  } catch (error) {
    console.error('Orders API error:', error)
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to fetch orders',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}

export async function POST(request) {
  try {
    await connectToDatabase()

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

    const orderData = await request.json()

    // Basic validation
    if (!orderData.sender?.name || !orderData.recipient?.name) {
      return NextResponse.json(
        {
          success: false,
          message: 'Sender and recipient information required'
        },
        { status: 400 }
      )
    }

    // Create order
    const newOrder = new Order({
      customerId: userId,
      sender: orderData.sender,
      recipient: orderData.recipient,
      package: orderData.package,
      delivery: orderData.delivery,
      pricing: orderData.pricing,
      status: 'pending',
      tracking: {
        currentLocation: {
          address: orderData.sender.address.street + ', ' + orderData.sender.address.city,
          coordinates: orderData.sender.address.coordinates || { lat: 28.6139, lng: 77.209 }
        },
        timeline: [{
          status: 'pending',
          title: 'Order Placed',
          description: 'Your order has been placed and is being processed',
          timestamp: new Date(),
          location: orderData.sender.address.city
        }]
      }
    })

    const savedOrder = await newOrder.save()

    return NextResponse.json({
      success: true,
      message: 'Order created successfully',
      data: {
        order: savedOrder,
        trackingUrl: `${process.env.NEXTAUTH_URL || 'http://localhost:3002'}/track/${savedOrder.orderId}`,
        orderSummary: {
          orderId: savedOrder.orderId,
          status: savedOrder.status,
          totalAmount: savedOrder.pricing.total,
          serviceType: savedOrder.delivery?.type || 'standard',
          trackingId: savedOrder.orderId
        }
      }
    }, { status: 201 })

  } catch (error) {
    console.error('Create order error:', error)
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to create order',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    )
  }
}