// Mock customer database with separate order tracking
export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  whatsappNumber?: string
  orders: Order[]
  totalOrders: number
  totalSpent: number
  joinDate: string
}

export interface Order {
  id: string
  customerId: string
  status: "picked_up" | "in_transit" | "out_for_delivery" | "delivered" | "cancelled"
  statusText: string
  sender: {
    name: string
    address: string
    phone: string
  }
  recipient: {
    name: string
    address: string
    phone: string
  }
  package: {
    description: string
    weight: number
    value: number
    size: string
  }
  pricing: {
    basePrice: number
    additionalCharges: number
    total: number
  }
  timeline: OrderEvent[]
  createdAt: string
  estimatedDelivery: string
  actualDelivery?: string
  review?: CustomerReview
}

export interface OrderEvent {
  status: string
  title: string
  description: string
  timestamp: string
  location: string
  completed: boolean
}

export interface CustomerReview {
  orderId: string
  customerId: string
  rating: number
  comment: string
  createdAt: string
  response?: string
}

// Mock data - Updated to include login emails
export const mockCustomers: Customer[] = [
  {
    id: "CUST001",
    name: "Rajesh Kumar",
    email: "rajesh.kumar@email.com", // Keep original
    phone: "+91 9876543210",
    whatsappNumber: "+91 9876543210",
    totalOrders: 5,
    totalSpent: 2250,
    joinDate: "2024-01-01",
    orders: [
      {
        id: "SW123456789",
        customerId: "CUST001",
        status: "delivered",
        statusText: "Delivered",
        sender: {
          name: "Rajesh Kumar",
          address: "45 Karol Bagh, New Delhi, Delhi 110005",
          phone: "+91 9876543210",
        },
        recipient: {
          name: "Priya Sharma",
          address: "78 Lajpat Nagar, New Delhi, Delhi 110024",
          phone: "+91 8765432109",
        },
        package: {
          description: "Electronics - Mobile Phone",
          weight: 0.5,
          value: 25000,
          size: "small",
        },
        pricing: {
          basePrice: 250,
          additionalCharges: 100,
          total: 350,
        },
        timeline: [
          {
            status: "picked_up",
            title: "Package Picked Up",
            description: "Package collected from sender",
            timestamp: "2024-01-14 09:15",
            location: "Karol Bagh, New Delhi",
            completed: true,
          },
          {
            status: "in_transit",
            title: "In Transit",
            description: "Package is on the way to destination",
            timestamp: "2024-01-14 12:30",
            location: "Processing Center, Delhi",
            completed: true,
          },
          {
            status: "out_for_delivery",
            title: "Out for Delivery",
            description: "Package is out for delivery",
            timestamp: "2024-01-15 08:00",
            location: "Lajpat Nagar, Delhi",
            completed: true,
          },
          {
            status: "delivered",
            title: "Delivered",
            description: "Package delivered successfully",
            timestamp: "2024-01-15 14:30",
            location: "Lajpat Nagar, Delhi",
            completed: true,
          },
        ],
        createdAt: "2024-01-14 09:00",
        estimatedDelivery: "2024-01-15 14:30",
        actualDelivery: "2024-01-15 14:30",
        review: {
          orderId: "SW123456789",
          customerId: "CUST001",
          rating: 5,
          comment: "Excellent service! Package delivered on time and in perfect condition.",
          createdAt: "2024-01-15 15:00",
        },
      },
      {
        id: "SW987654321",
        customerId: "CUST001",
        status: "in_transit",
        statusText: "In Transit",
        sender: {
          name: "Rajesh Kumar",
          address: "45 Karol Bagh, New Delhi, Delhi 110005",
          phone: "+91 9876543210",
        },
        recipient: {
          name: "Amit Singh",
          address: "156 Rohini, New Delhi, Delhi 110085",
          phone: "+91 7654321098",
        },
        package: {
          description: "Documents - Legal Papers",
          weight: 0.2,
          value: 0,
          size: "small",
        },
        pricing: {
          basePrice: 150,
          additionalCharges: 50,
          total: 200,
        },
        timeline: [
          {
            status: "picked_up",
            title: "Package Picked Up",
            description: "Package collected from sender",
            timestamp: "2024-01-16 10:15",
            location: "Karol Bagh, New Delhi",
            completed: true,
          },
          {
            status: "in_transit",
            title: "In Transit",
            description: "Package is on the way to destination",
            timestamp: "2024-01-16 13:30",
            location: "Processing Center, Delhi",
            completed: true,
          },
          {
            status: "out_for_delivery",
            title: "Out for Delivery",
            description: "Package is out for delivery",
            timestamp: "2024-01-17 09:00",
            location: "Rohini, Delhi",
            completed: false,
          },
          {
            status: "delivered",
            title: "Delivered",
            description: "Package delivered successfully",
            timestamp: "2024-01-17 15:00",
            location: "Rohini, Delhi",
            completed: false,
          },
        ],
        createdAt: "2024-01-16 10:00",
        estimatedDelivery: "2024-01-17 15:00",
      },
    ],
  },
  // Add default user for any email login
  {
    id: "CUST002",
    name: "Demo User",
    email: "user@example.com", // Default fallback
    phone: "+91 9876543210",
    whatsappNumber: "+91 9876543210",
    totalOrders: 3,
    totalSpent: 1450,
    joinDate: "2024-01-10",
    orders: [
      {
        id: "SW111222333",
        customerId: "CUST002",
        status: "delivered",
        statusText: "Delivered",
        sender: {
          name: "Demo User",
          address: "123 Demo Street, New Delhi, Delhi 110001",
          phone: "+91 9876543210",
        },
        recipient: {
          name: "Test Recipient",
          address: "456 Test Avenue, New Delhi, Delhi 110002",
          phone: "+91 8765432109",
        },
        package: {
          description: "Sample Package - Documents",
          weight: 0.3,
          value: 500,
          size: "small",
        },
        pricing: {
          basePrice: 200,
          additionalCharges: 50,
          total: 250,
        },
        timeline: [
          {
            status: "picked_up",
            title: "Package Picked Up",
            description: "Package collected from sender",
            timestamp: "2024-01-15 10:00",
            location: "Demo Street, New Delhi",
            completed: true,
          },
          {
            status: "in_transit",
            title: "In Transit",
            description: "Package is on the way to destination",
            timestamp: "2024-01-15 13:00",
            location: "Processing Center, Delhi",
            completed: true,
          },
          {
            status: "out_for_delivery",
            title: "Out for Delivery",
            description: "Package is out for delivery",
            timestamp: "2024-01-16 09:00",
            location: "Test Avenue, Delhi",
            completed: true,
          },
          {
            status: "delivered",
            title: "Delivered",
            description: "Package delivered successfully",
            timestamp: "2024-01-16 15:30",
            location: "Test Avenue, Delhi",
            completed: true,
          },
        ],
        createdAt: "2024-01-15 10:00",
        estimatedDelivery: "2024-01-16 15:30",
        actualDelivery: "2024-01-16 15:30",
      },
    ],
  },
  // Add Google user
  {
    id: "CUST003",
    name: "Google User",
    email: "user@gmail.com",
    phone: "+91 9876543210",
    whatsappNumber: "+91 9876543210",
    totalOrders: 2,
    totalSpent: 800,
    joinDate: "2024-01-12",
    orders: [
      {
        id: "SW444555666",
        customerId: "CUST003",
        status: "in_transit",
        statusText: "In Transit",
        sender: {
          name: "Google User",
          address: "789 Google Street, New Delhi, Delhi 110003",
          phone: "+91 9876543210",
        },
        recipient: {
          name: "Another Recipient",
          address: "321 Recipient Road, New Delhi, Delhi 110004",
          phone: "+91 7654321098",
        },
        package: {
          description: "Electronics - Gadget",
          weight: 1.2,
          value: 15000,
          size: "medium",
        },
        pricing: {
          basePrice: 300,
          additionalCharges: 100,
          total: 400,
        },
        timeline: [
          {
            status: "picked_up",
            title: "Package Picked Up",
            description: "Package collected from sender",
            timestamp: "2024-01-17 11:00",
            location: "Google Street, New Delhi",
            completed: true,
          },
          {
            status: "in_transit",
            title: "In Transit",
            description: "Package is on the way to destination",
            timestamp: "2024-01-17 14:00",
            location: "Processing Center, Delhi",
            completed: true,
          },
          {
            status: "out_for_delivery",
            title: "Out for Delivery",
            description: "Package is out for delivery",
            timestamp: "2024-01-18 10:00",
            location: "Recipient Road, Delhi",
            completed: false,
          },
          {
            status: "delivered",
            title: "Delivered",
            description: "Package delivered successfully",
            timestamp: "2024-01-18 16:00",
            location: "Recipient Road, Delhi",
            completed: false,
          },
        ],
        createdAt: "2024-01-17 11:00",
        estimatedDelivery: "2024-01-18 16:00",
      },
    ],
  },
]

// Updated function with fallback
export const getCustomerByEmail = (email: string): Customer | undefined => {
  // First try to find exact match
  let customer = mockCustomers.find((customer) => customer.email === email)

  // If no exact match, create a default customer for any email
  if (!customer) {
    customer = {
      id: "CUST_DEFAULT",
      name: email.split("@")[0] || "User",
      email: email,
      phone: "+91 9876543210",
      whatsappNumber: "+91 9876543210",
      totalOrders: 1,
      totalSpent: 350,
      joinDate: new Date().toISOString().split("T")[0],
      orders: [
        {
          id: "SW" + Math.random().toString(36).substr(2, 9).toUpperCase(),
          customerId: "CUST_DEFAULT",
          status: "delivered",
          statusText: "Delivered",
          sender: {
            name: email.split("@")[0] || "User",
            address: "Sample Address, New Delhi, Delhi 110001",
            phone: "+91 9876543210",
          },
          recipient: {
            name: "Sample Recipient",
            address: "Sample Delivery Address, New Delhi, Delhi 110002",
            phone: "+91 8765432109",
          },
          package: {
            description: "Sample Package - Welcome Package",
            weight: 0.5,
            value: 1000,
            size: "small",
          },
          pricing: {
            basePrice: 250,
            additionalCharges: 100,
            total: 350,
          },
          timeline: [
            {
              status: "picked_up",
              title: "Package Picked Up",
              description: "Package collected from sender",
              timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
              location: "Sample Address, New Delhi",
              completed: true,
            },
            {
              status: "in_transit",
              title: "In Transit",
              description: "Package is on the way to destination",
              timestamp: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000).toISOString(),
              location: "Processing Center, Delhi",
              completed: true,
            },
            {
              status: "out_for_delivery",
              title: "Out for Delivery",
              description: "Package is out for delivery",
              timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
              location: "Sample Delivery Area, Delhi",
              completed: true,
            },
            {
              status: "delivered",
              title: "Delivered",
              description: "Package delivered successfully",
              timestamp: new Date(Date.now() - 0.5 * 24 * 60 * 60 * 1000).toISOString(),
              location: "Sample Delivery Address, Delhi",
              completed: true,
            },
          ],
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          estimatedDelivery: new Date(Date.now() - 0.5 * 24 * 60 * 60 * 1000).toISOString(),
          actualDelivery: new Date(Date.now() - 0.5 * 24 * 60 * 60 * 1000).toISOString(),
        },
      ],
    }
  }

  return customer
}

export const getOrderById = (orderId: string): Order | undefined => {
  for (const customer of mockCustomers) {
    const order = customer.orders.find((order) => order.id === orderId)
    if (order) return order
  }
  return undefined
}

export const getCustomerOrders = (customerId: string): Order[] => {
  const customer = mockCustomers.find((c) => c.id === customerId)
  return customer?.orders || []
}
