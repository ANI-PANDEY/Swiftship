"use client"

import { useState, useEffect } from "react"
import { signIn, useSession } from "next-auth/react"
import { useRouter, useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Navigation } from "@/components/navigation"
import { Chrome, Loader2, Shield } from "lucide-react"

export default function SignInPage() {
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data: session, status } = useSession()
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard'

  useEffect(() => {
    if (status === 'authenticated') {
      router.push(callbackUrl)
    }
  }, [status, router, callbackUrl])

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true)
      const result = await signIn('google', {
        callbackUrl: callbackUrl,
        redirect: false
      })
      
      if (result?.error) {
        console.error('Sign in error:', result.error)
        // For development, we'll just show a message
        alert('Google OAuth not configured. Please set up Google OAuth credentials in .env file.')
      } else if (result?.url) {
        router.push(result.url)
      }
    } catch (error) {
      console.error('Sign in error:', error)
      alert('Sign in failed. Please check your configuration.')
    } finally {
      setIsLoading(false)
    }
  }

  // For development - create a demo user session
  const handleDemoSignIn = async () => {
    try {
      setIsLoading(true)
      // Create a demo session by directly navigating to dashboard
      // In a real app, this would go through proper authentication
      localStorage.setItem('demo-user', JSON.stringify({
        id: 'demo-user-123',
        name: 'Demo User',
        email: 'demo@example.com',
        image: null
      }))
      router.push('/dashboard')
    } catch (error) {
      console.error('Demo sign in error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <Navigation />
      
      <div className="pt-20 pb-16">
        <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <Card className="glass dark:glass-dark border-0 shadow-xl">
              <CardHeader className="text-center space-y-4">
                <div className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
                  <Shield className="h-8 w-8 text-white" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold text-gray-900 dark:text-white">
                    Welcome Back
                  </CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-400">
                    Sign in to your SwiftShip account
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                {/* Google Sign In Button */}
                <Button
                  onClick={handleGoogleSignIn}
                  disabled={isLoading}
                  className="w-full bg-white hover:bg-gray-50 text-gray-900 border border-gray-300 shadow-sm"
                  size="lg"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  ) : (
                    <Chrome className="h-5 w-5 mr-2" />
                  )}
                  Continue with Google
                </Button>

                {/* Demo Sign In Button (for development) */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300 dark:border-gray-600" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white dark:bg-gray-800 text-gray-500">
                      For Development
                    </span>
                  </div>
                </div>

                <Button
                  onClick={handleDemoSignIn}
                  disabled={isLoading}
                  variant="outline"
                  className="w-full"
                  size="lg"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  ) : (
                    <Shield className="h-5 w-5 mr-2" />
                  )}
                  Continue as Demo User
                </Button>

                {/* Features */}
                <div className="pt-6 space-y-4">
                  <div className="text-center">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                      Why choose SwiftShip?
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-3">
                    <div className="flex items-center space-x-3 text-sm">
                      <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                        <Shield className="h-4 w-4 text-blue-600" />
                      </div>
                      <span className="text-gray-700 dark:text-gray-300">Secure & Reliable</span>
                    </div>
                    
                    <div className="flex items-center space-x-3 text-sm">
                      <div className="w-8 h-8 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
                        <Loader2 className="h-4 w-4 text-green-600" />
                      </div>
                      <span className="text-gray-700 dark:text-gray-300">Real-time Tracking</span>
                    </div>
                    
                    <div className="flex items-center space-x-3 text-sm">
                      <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/20 rounded-full flex items-center justify-center">
                        <Chrome className="h-4 w-4 text-purple-600" />
                      </div>
                      <span className="text-gray-700 dark:text-gray-300">Fast Delivery</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Development Notice */}
            <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
              <div className="flex items-start space-x-3">
                <Shield className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <h4 className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                    Development Mode
                  </h4>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                    To enable Google OAuth, please configure your Google Cloud Console credentials in the .env file.
                    For now, you can use the "Demo User" option to test the application.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}