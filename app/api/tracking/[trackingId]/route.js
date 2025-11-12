import { NextResponse } from 'next/server'
import connectToDatabase from '@/lib/mongodb'
import Order from '@/models/Order'

export async function GET(request, { params }) {
  try {
    await connectToDatabase()
    const { trackingId } = params

    const order = await Order.findOne({
      orderId: trackingId,
    }).select("-payment -notes -cancellation")

    if (!order) {
      return NextResponse.json({
        success: false,
        message: "Tracking ID not found",
      }, { status: 404 })
    }

    // Prepare tracking data
    const trackingData = {
      orderId: order.orderId,
      status: order.status,
      sender: {
        name: order.sender.name,
        city: order.sender.address.city,
        state: order.sender.address.state,
      },
      recipient: {
        name: order.recipient.name,
        city: order.recipient.address.city,
        state: order.recipient.address.state,
        phone: order.recipient.phone,
      },
      package: {
        description: order.package.description,
        weight: order.package.weight,
      },
      delivery: {
        type: order.delivery.type,
        estimatedDate: order.delivery.estimatedDate,
        actualDate: order.delivery.actualDate,
      },
      tracking: order.tracking,
      createdAt: order.createdAt,
    }

    return NextResponse.json({
      success: true,
      data: trackingData,
    })
  } catch (error) {
    console.error("Tracking error:", error)
    return NextResponse.json({
      success: false,
      message: "Failed to get tracking information",
      error: process.env.NODE_ENV === "development" ? error.message : "Internal server error",
    }, { status: 500 })
  }
}