"use client"

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  MessageSquare, 
  Send, 
  Bot, 
  User, 
  X,
  Package,
  Calculator,
  Phone,
  Truck,
  MapPin,
  Clock
} from 'lucide-react'
import { useAIChat } from '@/hooks/use-ai-chat'
import { MiniLiveMap } from '@/components/mini-live-map'

interface SuggestedAction {
  type: string
  label: string
  orderId?: string
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
}

interface Message {
  id: string
  content: string
  type: 'user' | 'ai'
  timestamp: Date
  messageType?: 'info' | 'success' | 'error' | 'support' | 'order_action' | 'order_info' | 'text' | 'location_info'
  suggestedActions?: SuggestedAction[]
  data?: any
}

interface AIChatProps {
  className?: string
}

export function AIChat({ className = '' }: AIChatProps) {
  const { isOpen, toggleChat } = useAIChat()
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content:
        "👋 Hi! I'm SwiftShip AI, your personal delivery assistant. I can help you track orders, get pricing quotes, book deliveries, cancel orders, and answer any questions about our services. How can I help you today?",
      type: 'ai',
      timestamp: new Date(),
      messageType: 'info',
      suggestedActions: [
        { type: 'track_order', label: 'Track Order' },
        { type: 'get_quote', label: 'Get Pricing' },
        { type: 'book_delivery', label: 'Book Delivery' },
        { type: 'cancel_order', label: 'Cancel Order', variant: 'outline' }
      ]
    }
  ])
  const [inputMessage, setInputMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [conversationId, setConversationId] = useState<string>()
  const [processingActions, setProcessingActions] = useState<Set<string>>(new Set())
  const [selectedActions, setSelectedActions] = useState<Set<string>>(new Set())
  const [messageQueue, setMessageQueue] = useState<string[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  const sendMessage = async (message: string, isQuickAction = false) => {
    if (!message.trim()) return

    // If it's a quick action and we're already processing, add to queue
    if (isQuickAction && isLoading) {
      setMessageQueue(prev => [...prev, message])
      return
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      content: message,
      type: 'user',
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    if (!isQuickAction) {
      setInputMessage('')
    }
    setIsLoading(true)

    try {
      const response = await fetch('/api/ai-agent/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          conversationId,
          context: {}
        })
      })

      const data = await response.json()

      if (data.success) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: data.data.response,
          type: 'ai',
          timestamp: new Date(),
          messageType: data.data.messageType,
          suggestedActions: data.data.suggestedActions,
          data: data.data.data
        }

        setMessages(prev => [...prev, aiMessage])
        setConversationId(data.data.conversationId)
      } else {
        throw new Error(data.message || 'Failed to send message')
      }
    } catch (error) {
      console.error('Chat error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment or contact our support team directly.",
        type: 'ai',
        timestamp: new Date(),
        messageType: 'error'
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
      
      // Process queued messages
      if (messageQueue.length > 0) {
        const nextMessage = messageQueue[0]
        setMessageQueue(prev => prev.slice(1))
        setTimeout(() => sendMessage(nextMessage, true), 500)
      }
    }
  }

  // Process message queue when loading state changes
  useEffect(() => {
    if (!isLoading && messageQueue.length > 0) {
      const nextMessage = messageQueue[0]
      setMessageQueue(prev => prev.slice(1))
      setTimeout(() => sendMessage(nextMessage, true), 500)
    }
  }, [isLoading, messageQueue])

  const handleQuickAction = async (action: string, messageId?: string) => {
    const actionKey = `${action}-${messageId || 'global'}`
    
    // Prevent duplicate processing of the same action
    if (processingActions.has(actionKey)) {
      return
    }

    // Add to processing set
    setProcessingActions(prev => new Set(prev).add(actionKey))
    
    // Toggle selection state
    setSelectedActions(prev => {
      const newSet = new Set(prev)
      if (newSet.has(actionKey)) {
        newSet.delete(actionKey)
      } else {
        newSet.add(actionKey)
      }
      return newSet
    })

    let message = ''

    switch (action) {
      case 'Track Order':
        message = 'I want to track my order'
        break
      case 'Get Pricing':
        message = 'I need a pricing quote'
        break
      case 'Book Delivery':
        message = 'I want to book a delivery'
        break
      case 'Cancel Order':
        message = 'I want to cancel my order'
        break
      case 'Contact Support':
        message = 'I need help from support'
        break
      case 'View Full Details':
        message = 'Show me full order details'
        break
      case 'Contact Agent':
        message = 'I want to contact a delivery agent'
        break
      case 'Report Issue':
        message = 'I want to report an issue with my order'
        break
      case 'Get Exact Quote':
        message = 'I need an exact pricing quote'
        break
      case 'Compare Services':
        message = 'Show me different delivery service options'
        break
      case 'Start Booking':
        message = 'Start the booking process for me'
        break
      case 'Call Support':
        message = 'I want to call customer support'
        break
      case 'WhatsApp Support':
        message = 'Connect me to WhatsApp support'
        break
      default:
        message = action
    }

    try {
      await sendMessage(message, true)
    } finally {
      // Remove from processing set after a delay
      setTimeout(() => {
        setProcessingActions(prev => {
          const newSet = new Set(prev)
          newSet.delete(actionKey)
          return newSet
        })
      }, 1000)
    }
  }

  const handleSuggestedAction = async (action: SuggestedAction) => {
    const actionKey = `${action.type}-${action.orderId || 'global'}`
    
    // Prevent duplicate processing
    if (processingActions.has(actionKey)) {
      return
    }

    setProcessingActions(prev => new Set(prev).add(actionKey))

    try {
      switch (action.type) {
        case 'cancel_order':
          if (action.orderId) {
            // Handle specific order cancellation
            const confirmed = window.confirm(
              `Are you sure you want to cancel order ${action.orderId}? This action cannot be undone.`
            )
            if (confirmed) {
              const reason = window.prompt('Please provide a reason for cancellation:')
              if (reason) {
                await handleOrderCancellation(action.orderId, reason)
              }
            }
          } else {
            // General cancellation inquiry
            await sendMessage('I want to cancel my order', true)
          }
          break
        case 'show_live_map':
          if (action.orderId) {
            window.open(`/track?id=${action.orderId}`, '_blank')
          } else {
            await sendMessage('Show me live location of my order', true)
          }
          break
        case 'track_order':
          if (action.orderId) {
            window.open(`/track?id=${action.orderId}`, '_blank')
          } else {
            await sendMessage('I want to track my order', true)
          }
          break
        case 'get_quote':
          window.open('/book', '_blank')
          break
        case 'book_delivery':
          window.open('/book', '_blank')
          break
        default:
          await sendMessage(action.label, true)
      }
    } finally {
      setTimeout(() => {
        setProcessingActions(prev => {
          const newSet = new Set(prev)
          newSet.delete(actionKey)
          return newSet
        })
      }, 1000)
    }
  }

  const handleOrderCancellation = async (orderId: string, reason: string) => {
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'cancel',
          reason: reason
        })
      })

      const data = await response.json()

      if (data.success) {
        const successMessage: Message = {
          id: Date.now().toString(),
          content: `✅ Order ${orderId} has been successfully cancelled. You will receive a refund within 3-5 business days. A confirmation email has been sent to you.`,
          type: 'ai',
          timestamp: new Date(),
          messageType: 'success'
        }
        setMessages(prev => [...prev, successMessage])
      } else {
        throw new Error(data.message || 'Failed to cancel order')
      }
    } catch (error) {
      console.error('Order cancellation error:', error)
      const errorMessage: Message = {
        id: Date.now().toString(),
        content: `❌ Sorry, I couldn't cancel order ${orderId}. ${error instanceof Error ? error.message : 'Please try again or contact support.'}`,
        type: 'ai',
        timestamp: new Date(),
        messageType: 'error'
      }
      setMessages(prev => [...prev, errorMessage])
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(inputMessage)
  }

  const clearSelectedActions = () => {
    setSelectedActions(new Set())
  }

  const clearMessageQueue = () => {
    setMessageQueue([])
  }

  const getMessageTypeColor = (type?: string) => {
    switch (type) {
      case 'success': return 'text-green-600 dark:text-green-400'
      case 'error': return 'text-red-600 dark:text-red-400'
      case 'support': return 'text-orange-600 dark:text-orange-400'
      default: return 'text-gray-700 dark:text-gray-300'
    }
  }

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'track_order': return <Package className="h-4 w-4" />
      case 'show_live_map': return <MapPin className="h-4 w-4" />
      case 'get_quote': return <Calculator className="h-4 w-4" />
      case 'book_delivery': return <Truck className="h-4 w-4" />
      case 'cancel_order': return <X className="h-4 w-4" />
      case 'contact_support': return <Phone className="h-4 w-4" />
      // Legacy support for old action names
      case 'Track Order': return <Package className="h-4 w-4" />
      case 'Get Pricing': return <Calculator className="h-4 w-4" />
      case 'Book Delivery': return <Truck className="h-4 w-4" />
      case 'Cancel Order': return <X className="h-4 w-4" />
      case 'Contact Support': return <Phone className="h-4 w-4" />
      default: return null
    }
  }

  if (!isOpen) {
    return (
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 ${className}`}
      >
        <Button
          onClick={toggleChat}
          size="lg"
          className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg"
        >
          <MessageSquare className="h-5 w-5 sm:h-6 sm:w-6" />
        </Button>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-96 max-w-[calc(100vw-2rem)] h-[calc(100vh-2rem)] sm:h-[600px] max-h-[calc(100vh-2rem)] ${className}`}
    >
      <Card className="h-full flex flex-col shadow-2xl border-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-t-lg">
          <div className="flex items-center space-x-2">
            <Bot className="h-5 w-5" />
            <CardTitle className="text-lg">SwiftShip AI</CardTitle>
            {messageQueue.length > 0 && (
              <div className="bg-white/20 rounded-full px-2 py-1 text-xs">
                Queue: {messageQueue.length}
              </div>
            )}
          </div>
          <div className="flex items-center space-x-1">
            {isLoading && (
              <div className="w-4 h-4 border border-white border-t-transparent rounded-full animate-spin" />
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleChat}
              className="h-8 w-8 p-0 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="flex-1 flex flex-col p-0 min-h-0">
          <ScrollArea className="flex-1 p-4 overflow-hidden">
            <div className="space-y-4 min-w-0">
              <AnimatePresence>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'} min-w-0`}
                  >
                    <div className={`flex items-start space-x-2 max-w-[85%] min-w-0 ${message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                      <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                        message.type === 'user' 
                          ? 'bg-blue-600 text-white' 
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                      }`}>
                        {message.type === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                      </div>
                      
                      <div className="flex flex-col space-y-2 min-w-0 flex-1">
                        <div className={`rounded-lg px-3 py-2 break-words overflow-hidden ai-chat-container ${
                          message.type === 'user'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100'
                        }`}>
                          <div className={`text-sm whitespace-pre-wrap ai-chat-message ${getMessageTypeColor(message.messageType)}`}>
                            {message.content}
                          </div>
                        </div>
                        
                        {/* Show mini live map for location-related messages */}
                        {message.type === 'ai' && message.messageType === 'location_info' && (
                          <div className="mt-4 transform transition-all duration-300 hover:scale-105">
                            <MiniLiveMap orderId="SW123457" />
                          </div>
                        )}
                        
                        {message.suggestedActions && message.suggestedActions.length > 0 && (
                          <div className="flex flex-wrap gap-1 max-w-full overflow-hidden">
                            {message.suggestedActions.map((action, index) => {
                              const actionKey = `${action.type}-${action.orderId || message.id}`
                              const isProcessing = processingActions.has(actionKey)
                              const isSelected = selectedActions.has(actionKey)
                              
                              return (
                                <Button
                                  key={index}
                                  variant={action.variant || (isSelected ? "default" : "outline")}
                                  size="sm"
                                  onClick={() => handleSuggestedAction(action)}
                                  className={`h-8 text-xs transition-all duration-200 flex-shrink-0 max-w-full transform hover:scale-105 shadow-sm hover:shadow-md font-medium ${
                                    action.type === 'show_live_map' 
                                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white border-0' 
                                      : action.type === 'track_order'
                                        ? 'bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white border-0'
                                        : action.type === 'cancel_order'
                                          ? 'bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white border-0'
                                          : isSelected 
                                            ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:from-green-600 hover:to-emerald-600 border-0' 
                                            : action.variant === 'destructive'
                                              ? 'hover:bg-red-50 dark:hover:bg-red-900/20'
                                              : 'hover:bg-blue-50 dark:hover:bg-blue-900/20'
                                  } ${
                                    isProcessing ? 'opacity-75 cursor-wait animate-pulse' : ''
                                  }`}
                                  disabled={isProcessing}
                                >
                                  {isProcessing ? (
                                    <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin mr-1.5 flex-shrink-0" />
                                  ) : (
                                    <span className="mr-1.5">{getActionIcon(action.type)}</span>
                                  )}
                                  <span className="truncate">{action.label}</span>
                                  {action.orderId && (
                                    <span className="ml-1 text-xs opacity-75">({action.orderId})</span>
                                  )}
                                  {isSelected && !isProcessing && (
                                    <span className="ml-1.5 text-xs flex-shrink-0">✓</span>
                                  )}
                                </Button>
                              )
                            })}
                          </div>
                        )}
                        
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {isLoading && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="flex items-start space-x-2">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                      <Bot className="h-4 w-4 text-gray-600 dark:text-gray-300" />
                    </div>
                    <div className="bg-gray-100 dark:bg-gray-800 rounded-lg px-3 py-2">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          <div className="border-t p-4 min-w-0">
            {/* Quick Actions Bar */}
            {selectedActions.size > 0 && (
              <div className="mb-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between mb-1">
                  <div className="text-xs text-blue-600 dark:text-blue-400 truncate">
                    Selected Actions ({selectedActions.size}):
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearSelectedActions}
                    className="h-5 px-2 text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-800 flex-shrink-0"
                  >
                    Clear
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1 max-w-full overflow-hidden">
                  {Array.from(selectedActions).map((actionKey) => {
                    const action = actionKey.split('-')[0]
                    return (
                      <div key={actionKey} className="bg-blue-100 dark:bg-blue-800 text-blue-800 dark:text-blue-200 px-2 py-1 rounded text-xs truncate max-w-full">
                        {action}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
            
            <form onSubmit={handleSubmit} className="flex space-x-2 min-w-0">
              <Input
                ref={inputRef}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={
                  messageQueue.length > 0 
                    ? `${messageQueue.length} messages queued...` 
                    : "Type your message..."
                }
                disabled={false} // Never disable input
                className="flex-1 min-w-0"
              />
              <Button 
                type="submit" 
                disabled={!inputMessage.trim()}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 flex-shrink-0"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
            
            {/* Status indicator */}
            {(isLoading || messageQueue.length > 0) && (
              <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
                <div className="flex items-center">
                  {isLoading && (
                    <>
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse mr-2" />
                      Processing...
                    </>
                  )}
                  {messageQueue.length > 0 && !isLoading && (
                    <>
                      <Clock className="h-3 w-3 mr-1" />
                      {messageQueue.length} message{messageQueue.length > 1 ? 's' : ''} queued
                    </>
                  )}
                </div>
                {messageQueue.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearMessageQueue}
                    className="h-5 px-2 text-xs text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    Clear Queue
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
