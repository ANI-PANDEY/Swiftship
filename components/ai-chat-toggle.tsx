"use client"

import { Button } from '@/components/ui/button'
import { MessageSquare } from 'lucide-react'
import { useAIChat } from '@/hooks/use-ai-chat'
import { motion } from 'framer-motion'

interface AIChatToggleProps {
  className?: string
  variant?: 'default' | 'outline' | 'ghost'
  size?: 'sm' | 'default' | 'lg'
}

export function AIChatToggle({ 
  className = '', 
  variant = 'default',
  size = 'default'
}: AIChatToggleProps) {
  const { toggleChat, isOpen } = useAIChat()

  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      <Button
        onClick={toggleChat}
        variant={variant}
        size={size}
        className={`relative ${className}`}
      >
        <MessageSquare className="h-4 w-4 mr-2" />
        {isOpen ? 'Close AI Chat' : 'AI Assistant'}
        
        {/* Notification dot for new features */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"
        />
      </Button>
    </motion.div>
  )
}