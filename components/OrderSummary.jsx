"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { 
  CheckCircle, 
  Package, 
  MapPin, 
  Clock, 
  Phone, 
  Mail, 
  MessageCircle,
  Copy,
  ExternalLink,
  Truck,
  User,
  CreditCard,
  Calendar
} from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

export function OrderSummary({ orderId, orderData = null, onClose }) {
  const [order, setOrder] = useState(orderData)
  const [loading, setLoading] = useState(!orderData)
  const [error, setError] = useState("")
  const router = useRouter()

  useEffect(() => {
    if (!orderData && orderId) {
      fetchOrderDetails()
    }
  }, [orderId, orderData])

  const fetchOrderDetails = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem('token')
      
      const response = await fetch(`/api/orders/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      const data = await response.json()
      
      if (data.success) {
        setOrder(data.data.order)
      } else {
        setError(data.message || 'Failed to fetch order details')
      }
    } catch (error) {
      console.error('Error fetching order:', error)
      setError('Failed to load order details')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text)
    toast.success(`${label} copied to clipboard!`)
  }

  const getStatusColor = (status) => {
    const colors = {
      'pending': 'bg-yellow-500',
      'confirmed': 'bg-blue-500',
      'picked_up': 'bg-purple-500',
      'in_transit': 'bg-orange-500',
      'out_for_delivery': 'bg-indigo-500',
      'delivered': 'bg-green-500',
      'cancelled': 'bg-red-500',
      'failed': 'bg-red-600'
    }
    return colors[status] || 'bg-gray-500'
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading order details...</span>
      </div>
    )
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50 dark:bg-red-900/20">
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <div className="h-5 w-5 text-red-600">⚠️</div>
            <p className="text-red-700 dark:text-red-400">{error}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!order) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-gray-600 dark:text-gray-400">No order data available</p>
        </CardContent>
      </Card>
    )
  }

  const orderSummary = order.orderSummary || {}

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      {/* Success Header */}
      <Card className="border-green-200 bg-green-50 dark:bg-green-900/20">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-green-500 flex items-center justify-center">
              <CheckCircle className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-green-800 dark:text-green-200">
                Order Placed Successfully!
              </h2>
              <p className="text-green-600 dark:text-green-400">
                Your package will be picked up soon
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Order Details */}
      <Card className="glass dark:glass-dark border-0">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Order #{orderSummary.orderId || order.orderId}
              </CardTitle>
              <CardDescription>
                Placed on {formatDate(order.createdAt)}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge className={`${getStatusColor(orderSummary.status || order.status)} text-white`}>
                {orderSummary.statusText || order.status}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(orderSummary.orderId || order.orderId, 'Order ID')}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Quick Actions */}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => router.push(`/track/${orderSummary.trackingId || order.orderId}`)}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              <Truck className="h-4 w-4 mr-2" />
              Track Package
            </Button>
            <Button
              variant="outline"
              onClick={() => window.open(order.trackingUrl, '_blank')}
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Share Tracking
            </Button>
            {orderSummary.canCancel && (
              <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50">
                Cancel Order
              </Button>
            )}
          </div>

          <Separator />

          {/* Order Summary */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Service Details */}
            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Truck className="h-4 w-4" />
                Service Details
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Service Type:</span>
                  <span className="font-medium capitalize">
                    {orderSummary.serviceType || order.delivery?.type}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Package Weight:</span>
                  <span className="font-medium">{order.package?.weight} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Total Amount:</span>
                  <span className="font-semibold text-green-600">
                    {formatCurrency(orderSummary.totalAmount || order.pricing?.total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Delivery Timeline */}
            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Delivery Timeline
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Estimated Delivery:</span>
                  <span className="font-medium">
                    {formatDate(orderSummary.estimatedDelivery || order.delivery?.estimatedDate)}
                  </span>
                </div>
                {orderSummary.timeRemaining && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Time Remaining:</span>
                    <span className="font-medium text-blue-600">
                      {orderSummary.timeRemaining}
                    </span>
                  </div>
                )}
                {orderSummary.isInProgress && (
                  <div className="flex items-center gap-2 text-green-600">
                    <Clock className="h-4 w-4" />
                    <span className="text-sm">Your order is in progress</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <Separator />

          {/* Addresses */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Pickup Address */}
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <MapPin className="h-4 w-4 text-blue-600" />
                Pickup Address
              </h3>
              <div className="text-sm space-y-1">
                <p className="font-medium">{order.sender?.name}</p>
                <p className="text-gray-600 dark:text-gray-400">
                  {order.sender?.address?.street}<br />
                  {order.sender?.address?.city}, {order.sender?.address?.state}<br />
                  {order.sender?.address?.zipCode}
                </p>
                <p className="text-blue-600">{order.sender?.phone}</p>
              </div>
            </div>

            {/* Delivery Address */}
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <MapPin className="h-4 w-4 text-green-600" />
                Delivery Address
              </h3>
              <div className="text-sm space-y-1">
                <p className="font-medium">{order.recipient?.name}</p>
                <p className="text-gray-600 dark:text-gray-400">
                  {order.recipient?.address?.street}<br />
                  {order.recipient?.address?.city}, {order.recipient?.address?.state}<br />
                  {order.recipient?.address?.zipCode}
                </p>
                <p className="text-green-600">{order.recipient?.phone}</p>
              </div>
            </div>
          </div>

          {/* Assigned Agent (if available) */}
          {order.assignedAgent && (
            <>
              <Separator />
              <div className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Assigned Delivery Agent
                </h3>
                <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <div>
                    <p className="font-medium">
                      {order.assignedAgent.firstName} {order.assignedAgent.lastName}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Vehicle: {order.assignedAgent.vehicleNumber}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(`tel:${order.assignedAgent.phone}`)}
                  >
                    <Phone className="h-4 w-4 mr-2" />
                    Call Agent
                  </Button>
                </div>
              </div>
            </>
          )}

          <Separator />

          {/* Customer Support */}
          <div className="space-y-3">
            <h3 className="font-semibold">Need Help?</h3>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(`tel:${order.customerSupport?.phone}`)}
              >
                <Phone className="h-4 w-4 mr-2" />
                Call Support
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(`mailto:${order.customerSupport?.email}`)}
              >
                <Mail className="h-4 w-4 mr-2" />
                Email Us
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(`https://wa.me/${order.customerSupport?.whatsapp?.replace('+', '')}`)}
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                WhatsApp
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-center gap-4">
        <Button
          onClick={() => router.push('/dashboard')}
          variant="outline"
        >
          View All Orders
        </Button>
        <Button
          onClick={() => router.push('/book')}
          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
        >
          Book Another Delivery
        </Button>
        {onClose && (
          <Button onClick={onClose} variant="outline">
            Close
          </Button>
        )}
      </div>
    </motion.div>
  )
}