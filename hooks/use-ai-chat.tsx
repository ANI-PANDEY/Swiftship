"use client"

import { createContext, useContext, useState, ReactNode } from 'react'

interface AIChatContextType {
  isOpen: boolean
  toggleChat: () => void
  openChat: () => void
  closeChat: () => void
}

const AIChatContext = createContext<AIChatContextType | undefined>(undefined)

export function AIChatProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)

  const toggleChat = () => setIsOpen(prev => !prev)
  const openChat = () => setIsOpen(true)
  const closeChat = () => setIsOpen(false)

  return (
    <AIChatContext.Provider value={{ isOpen, toggleChat, openChat, closeChat }}>
      {children}
    </AIChatContext.Provider>
  )
}

export function useAIChat() {
  const context = useContext(AIChatContext)
  if (context === undefined) {
    throw new Error('useAIChat must be used within an AIChatProvider')
  }
  return context
}