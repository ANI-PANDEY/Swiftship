"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Navigation } from "@/components/navigation"
import { Package, Truck, CheckCircle, Plus, Eye, DollarSign, Crown } from "lucide-react"

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [stats, setStats] = useState({
    totalOrders: 0,
    activeOrders: 0,
    completedOrders: 0,
    totalSpent: 0
  })

  useEffect(() => {
    if (status === 'unauthenticated') {
      // Check for demo user in localStorage
      const demoUser = localStorage.getItem('demo-user')
      if (!demoUser) {
        router.push('/auth/signin?callbackUrl=/dashboard')
      }
    }
  }, [status, router])

  useEffect(() => {
    if (session || localStorage.getItem('demo-user')) {
      initializeDashboard()
    }
  }, [session])

  const initializeDashboard = async () => {
    try {
      // Check for demo user
      const demoUser = localStorage.getItem('demo-user')
      if (demoUser) {
        // For demo user, set some mock data
        setStats({
          totalOrders: 3,
          activeOrders: 1,
          completedOrders: 2,
          totalSpent: 1250
        })
        setOrders([
          {
            _id: 'demo-1',
            orderId: 'SW123456',
            recipient: { name: 'John Doe' },
            status: 'delivered',
            pricing: { total: 450 },
            createdAt: new Date().toISOString()
          },
          {
            _id: 'demo-2',
            orderId: 'SW123457',
            recipient: { name: 'Jane Smith' },
            status: 'in_transit',
            pricing: { total: 800 },
            createdAt: new Date().toISOString()
          }
        ])
        setIsLoading(false)
        return
      }

      // Fetch user orders and stats for real users
      const token = localStorage.getItem('token') || session?.accessToken

      if (!token && !demoUser) {
        router.push('/auth/signin?callbackUrl=/dashboard')
        return
      }

      // Try to fetch recent orders (will fail gracefully if API not available)
      try {
        const ordersResponse = await fetch('/api/orders?limit=5', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })

        if (ordersResponse.ok) {
          const ordersData = await ordersResponse.json()
          if (ordersData.success && ordersData.data) {
            setOrders(ordersData.data.orders || [])
            
            // Calculate stats
            const totalOrders = ordersData.data.total || ordersData.data.orders?.length || 0
            const orders = ordersData.data.orders || []
            const activeOrders = orders.filter(order => 
              ['pending', 'confirmed', 'picked_up', 'in_transit', 'out_for_delivery'].includes(order.status)
            ).length
            const completedOrders = orders.filter(order => 
              order.status === 'delivered'
            ).length
            const totalSpent = orders.reduce((sum, order) => 
              sum + (order.pricing?.total || 0), 0
            )

            setStats({
              totalOrders,
              activeOrders,
              completedOrders,
              totalSpent
            })
          } else {
            // API returned success: false
            console.log('API returned error:', ordersData.message)
            setOrders([])
            setStats({ totalOrders: 0, activeOrders: 0, completedOrders: 0, totalSpent: 0 })
          }
        } else {
          // HTTP error status
          console.log('API request failed with status:', ordersResponse.status)
          const errorText = await ordersResponse.text()
          console.log('Error response:', errorText)
          setOrders([])
          setStats({ totalOrders: 0, activeOrders: 0, completedOrders: 0, totalSpent: 0 })
        }
      } catch (apiError) {
        console.log('API request failed:', apiError.message)
        setOrders([])
        setStats({ totalOrders: 0, activeOrders: 0, completedOrders: 0, totalSpent: 0 })
      }
    } catch (err) {
      console.error("Dashboard initialization error:", err)
      setError("Failed to load dashboard data")
    } finally {
      setIsLoading(false)
    }
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  const getStatusColor = (status) => {
    const colors = {
      'pending': 'bg-yellow-500',
      'confirmed': 'bg-blue-500',
      'picked_up': 'bg-purple-500',
      'in_transit': 'bg-orange-500',
      'out_for_delivery': 'bg-indigo-500',
      'delivered': 'bg-green-500',
      'cancelled': 'bg-red-500'
    }
    return colors[status] || 'bg-gray-500'
  }

  // Loading state
  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <Navigation />
        <div className="pt-20 pb-16 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    )
  }

  // Get user info from session or demo user
  const demoUser = localStorage.getItem('demo-user')
  const user = session?.user || (demoUser ? JSON.parse(demoUser) : null)

  if (!session && !demoUser) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <Navigation />
      <div className="pt-20 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="space-y-8"
          >
            {/* Welcome Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  Welcome back, {user?.name?.split(' ')[0] || 'User'}! 👋
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  Here's what's happening with your deliveries
                </p>
              </div>
              <div className="flex items-center gap-4">
                {(user?.loyaltyTier || demoUser) && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-yellow-100 dark:bg-yellow-900/20 rounded-full">
                    <Crown className="h-4 w-4 text-yellow-600" />
                    <span className="text-sm font-medium text-yellow-700 dark:text-yellow-400 capitalize">
                      {user?.loyaltyTier || 'Bronze'} Member
                    </span>
                  </div>
                )}
                <Button onClick={() => router.push('/book')} className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                  <Plus className="h-4 w-4 mr-2" />
                  New Delivery
                </Button>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="glass dark:glass-dark border-0">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Orders</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalOrders}</p>
                    </div>
                    <div className="h-12 w-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                      <Package className="h-6 w-6 text-blue-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass dark:glass-dark border-0">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Active Orders</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.activeOrders}</p>
                    </div>
                    <div className="h-12 w-12 bg-orange-100 dark:bg-orange-900/20 rounded-lg flex items-center justify-center">
                      <Truck className="h-6 w-6 text-orange-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass dark:glass-dark border-0">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Completed</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.completedOrders}</p>
                    </div>
                    <div className="h-12 w-12 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                      <CheckCircle className="h-6 w-6 text-green-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass dark:glass-dark border-0">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Spent</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {formatCurrency(stats.totalSpent)}
                      </p>
                    </div>
                    <div className="h-12 w-12 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center">
                      <DollarSign className="h-6 w-6 text-purple-600" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Orders */}
            <Card className="glass dark:glass-dark border-0">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Recent Orders</CardTitle>
                    <CardDescription>Your latest delivery orders</CardDescription>
                  </div>
                  <Button variant="outline" onClick={() => router.push('/orders')}>
                    View All
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {orders.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No orders yet</h3>
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      Start by booking your first delivery
                    </p>
                    <Button onClick={() => router.push('/book')}>
                      <Plus className="h-4 w-4 mr-2" />
                      Book Delivery
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <div key={order._id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className="h-10 w-10 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                            <Package className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">
                              #{order.orderId}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {order.recipient?.name} • {formatDate(order.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Badge className={`${getStatusColor(order.status)} text-white`}>
                            {order.status.replace('_', ' ')}
                          </Badge>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {formatCurrency(order.pricing?.total || 0)}
                          </p>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push(`/track/${order.orderId}`)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  )
}