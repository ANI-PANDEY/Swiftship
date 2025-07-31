"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useSession, signOut } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ModeToggle } from "@/components/mode-toggle"
import { AIChatToggle } from "@/components/ai-chat-toggle"
import { Menu, Package, Truck, User, LogOut, Settings, ShoppingBag, Crown } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

const navigation = [
  { name: "Home", href: "/" },
  { name: "Track", href: "/track" },
  { name: "Book Delivery", href: "/book" },
  { name: "Contact", href: "/contact" },
]

export function Navigation() {
  const [isScrolled, setIsScrolled] = useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const { data: session, status } = useSession()
  const [demoUser, setDemoUser] = useState(null)

  useEffect(() => {
    // Check for demo user in localStorage
    const demo = localStorage.getItem('demo-user')
    if (demo) {
      setDemoUser(JSON.parse(demo))
    }
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    // Store JWT token when session is available
    if (session?.accessToken) {
      localStorage.setItem('token', session.accessToken)
    }
  }, [session])

  return (
    <nav
      className={cn(
        "fixed top-0 w-full z-50 transition-all duration-300",
        isScrolled ? "glass dark:glass-dark shadow-lg" : "bg-transparent",
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <div className="relative">
              <Package className="h-8 w-8 text-blue-600" />
              <Truck className="h-4 w-4 text-blue-400 absolute -top-1 -right-1" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              SwiftShip
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "text-sm font-medium transition-colors hover:text-blue-600",
                  pathname === item.href ? "text-blue-600" : "text-gray-700 dark:text-gray-300",
                )}
              >
                {item.name}
              </Link>
            ))}
          </div>

          {/* Right side buttons */}
          <div className="hidden md:flex items-center space-x-4">
            <AIChatToggle variant="ghost" size="sm" />
            <ModeToggle />
            {session || demoUser ? (
              <div className="flex items-center space-x-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={(session?.user?.image || demoUser?.image) || ''} alt={(session?.user?.name || demoUser?.name) || ''} />
                        <AvatarFallback>
                          {(session?.user?.name || demoUser?.name)?.charAt(0).toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56" align="end" forceMount>
                    <div className="flex items-center justify-start gap-2 p-2">
                      <div className="flex flex-col space-y-1 leading-none">
                        <p className="font-medium">{session?.user?.name || demoUser?.name}</p>
                        <p className="w-[200px] truncate text-sm text-muted-foreground">
                          {session?.user?.email || demoUser?.email}
                        </p>
                        {(session?.user?.loyaltyTier || demoUser) && (
                          <div className="flex items-center gap-1">
                            <Crown className="h-3 w-3 text-yellow-500" />
                            <span className="text-xs capitalize text-yellow-600">
                              {session?.user?.loyaltyTier || 'Bronze'} Member
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard" className="cursor-pointer">
                        <User className="mr-2 h-4 w-4" />
                        Dashboard
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/orders" className="cursor-pointer">
                        <ShoppingBag className="mr-2 h-4 w-4" />
                        My Orders
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/profile" className="cursor-pointer">
                        <Settings className="mr-2 h-4 w-4" />
                        Profile Settings
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="cursor-pointer"
                      onClick={async () => {
                        try {
                          localStorage.removeItem('token')
                          localStorage.removeItem('demo-user')
                          if (session) {
                            await signOut({ callbackUrl: '/' })
                          } else {
                            // For demo user, just redirect
                            router.push('/')
                          }
                          setDemoUser(null)
                          toast.success('Signed out successfully')
                        } catch (error) {
                          toast.error('Error signing out')
                        }
                      }}
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/auth/signin">Sign In</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href="/auth/signin">Sign Up</Link>
                </Button>
              </div>
            )}
          </div>

          {/* Mobile menu */}
          <div className="md:hidden flex items-center space-x-2">
            <ModeToggle />
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent>
                <div className="flex flex-col space-y-4 mt-8">
                  {navigation.map((item) => (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={cn(
                        "text-sm font-medium transition-colors hover:text-blue-600",
                        pathname === item.href ? "text-blue-600" : "text-gray-700 dark:text-gray-300",
                      )}
                    >
                      {item.name}
                    </Link>
                  ))}
                  <div className="pt-4 border-t">
                    {session || demoUser ? (
                      <div className="space-y-4">
                        <div className="flex items-center gap-3 p-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={(session?.user?.image || demoUser?.image) || ''} alt={(session?.user?.name || demoUser?.name) || ''} />
                            <AvatarFallback>
                              {(session?.user?.name || demoUser?.name)?.charAt(0).toUpperCase() || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <p className="font-medium text-sm">{session?.user?.name || demoUser?.name}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {session?.user?.email || demoUser?.email}
                            </p>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Button variant="ghost" className="w-full justify-start" asChild>
                            <Link href="/dashboard">
                              <User className="h-4 w-4 mr-2" />
                              Dashboard
                            </Link>
                          </Button>
                          <Button variant="ghost" className="w-full justify-start" asChild>
                            <Link href="/orders">
                              <ShoppingBag className="h-4 w-4 mr-2" />
                              My Orders
                            </Link>
                          </Button>
                          <Button variant="ghost" className="w-full justify-start" asChild>
                            <Link href="/profile">
                              <Settings className="h-4 w-4 mr-2" />
                              Profile
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            className="w-full justify-start"
                            onClick={async () => {
                              try {
                                localStorage.removeItem('token')
                                localStorage.removeItem('demo-user')
                                if (session) {
                                  await signOut({ callbackUrl: '/' })
                                } else {
                                  // For demo user, just redirect
                                  router.push('/')
                                }
                                setDemoUser(null)
                                toast.success('Signed out successfully')
                              } catch (error) {
                                toast.error('Error signing out')
                              }
                            }}
                          >
                            <LogOut className="h-4 w-4 mr-2" />
                            Sign Out
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Button variant="ghost" className="w-full" asChild>
                          <Link href="/auth/signin">Sign In</Link>
                        </Button>
                        <Button className="w-full" asChild>
                          <Link href="/auth/signin">Sign Up</Link>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  )
}
