import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { WhatsAppFloat } from "@/components/whatsapp-float"
import { AIChatProvider } from "@/hooks/use-ai-chat"
import { AIChat } from "@/components/ai-chat"
import { LocationNotifications } from "@/components/location-notifications"
import { ContinuousDeliveryVan } from "@/components/continuous-delivery-van"
import { SessionProvider } from "@/components/SessionProvider"
const inter = Inter({ subsets: ["latin"] })
export const metadata: Metadata = {
  title: "SwiftShip Couriers - Fast & Reliable Delivery Service",
  description: "Professional courier and delivery services with real-time tracking",
    generator: 'v0.dev'
}
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <SessionProvider>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange={false}>
            <AIChatProvider>
              {children}
              <WhatsAppFloat />
              <AIChat />
              <LocationNotifications />
              <ContinuousDeliveryVan />
              <Toaster />
          </AIChatProvider>
        </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  )
}
