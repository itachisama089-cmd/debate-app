'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Turnstile } from '@marsidev/react-turnstile'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const [error, setError] = useState('')
  
  // Using undefined to match Supabase's TypeScript definitions
  const [captchaToken, setCaptchaToken] = useState<string | undefined>(undefined)
  
  const router = useRouter()

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (isSignUp) {
      const { error } = await supabase().auth.signUp({ 
        email, 
        password,
        options: { captchaToken } 
      })
      
      if (error) {
        setError(error.message)
      } else {
        setError('Account created! Check your email (and spam folder) for the confirmation link, then log in.')
        setIsSignUp(false)
      }
    } else {
      const { error } = await supabase().auth.signInWithPassword({ 
        email, 
        password,
        options: { captchaToken } 
      })
      
      if (error) {
        setError(error.message)
      } else {
        router.push('/dashboard')
      }
    }
    setLoading(false)
  }

  const handleGoogle = async () => {
    setError('')
    const { error } = await supabase().auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`
      },
    })
    if (error) setError(error.message)
  }

  const handleResend = async () => {
    if (!email) {
      setError('Enter your email below first.')
      return
    }
    const { error } = await supabase().auth.resend({ type: 'signup', email })
    setError(error ? error.message : 'Account created! A new confirmation email was sent. Check your inbox and spam folder.')
  }

  return (
    <div className="min-h-screen flex">
      {/* LEFT SIDE - Branding & Art (Hidden on Mobile) */}
      <div className="hidden lg:flex lg:w-1/2 bg-[var(--color-surface)] flex-col justify-center items-center p-12 relative overflow-hidden">
        {/* Updated to .png and adjusted opacity to 40 */}
        <img
          src="/debate-bg.png"
          alt="Debate background"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="w-12 h-12 bg-[var(--color-gold)] rounded-full flex items-center justify-center mb-6">
            <span className="text-xl font-bold text-[var(--color-surface)]">P</span>
          </div>
          <h1 className="text-4xl font-bold mb-4">Parley</h1>
          <h2 className="text-3xl font-semibold mb-4">Two sides. <br /> One table.</h2>
          <p className="text-lg text-[var(--color-text-muted)] max-w-md text-center">
            Debate. Discuss. Decide. Step up to the table and let your arguments speak.
          </p>
        </div>
      </div>

      {/* RIGHT SIDE - Login Form */}
      <div className="flex-1 flex flex-col justify-center p-6 md:p-12">
        <div className="w-full max-w-md mx-auto">
          {/* Mobile Branding */}
          <div className="lg:hidden flex flex-col items-center mb-8">
            <div className="w-12 h-12 bg-[var(--color-gold)] rounded-full flex items-center justify-center mb-4">
              <span className="text-xl font-bold text-[var(--color-surface)]">P</span>
            </div>
            <h1 className="text-2xl font-bold">Welcome to Parley</h1>
          </div>

          {/* Form Header */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-2">{isSignUp ? 'Create an account' : 'Welcome back'}</h2>
            <p className="text-[var(--color-text-muted)]">{isSignUp ? 'Sign up to start debating.' : 'Sign in to continue your parley.'}</p>
          </div>

          {/* Form */}
          <form onSubmit={handleAuth} className="space-y-4">
            {error && (
              <div className="p-3 text-sm bg-red-500/10 text-red-500 rounded-lg">
                {error}
                {error.toLowerCase().includes('not confirmed') && (
                  <button type="button" onClick={handleResend} className="text-[var(--color-gold)] block ml-1 font-semibold mt-1">
                    Resend confirmation email
                  </button>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 text-[var(--color-text-muted)]" size={20} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border)] rounded-lg py-2.5 pl-10 pr-4 focus:outline-none focus:border-[var(--color-gold)] transition-colors"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 text-[var(--color-text-muted)]" size={20} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border)] rounded-lg py-2.5 pl-10 pr-10 focus:outline-none focus:border-[var(--color-gold)] transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Cloudflare Turnstile Widget */}
            <div className="flex justify-center my-4">
              <Turnstile
                siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
                onSuccess={(token) => setCaptchaToken(token)}
                onExpire={() => setCaptchaToken(undefined)}
              />
            </div>

            <Button
              type="submit"
              disabled={loading || !captchaToken}
              className="w-full bg-[var(--color-gold)] hover:bg-[var(--color-gold)]/90 text-[var(--color-surface)] font-semibold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  {isSignUp ? 'Sign Up' : 'Sign In'}
                  <ArrowRight size={20} />
                </>
              )}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <hr className="border-[var(--color-border)]" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-[var(--color-background)] text-[var(--color-text-muted)]">or</span>
            </div>
          </div>

          {/* Google Sign In Button */}
          <div>
            <Button
              type="button"
              onClick={handleGoogle}
              className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-border)] transition-colors font-semibold py-2.5 rounded-lg flex items-center justify-center gap-2"
            >
              {/* Proper multi-color Google Logo */}
              <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continue with Google
            </Button>
          </div>

          {/* Toggle Sign Up / Log In */}
          <div className="text-center mt-6">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp)
                setError('')
                setCaptchaToken(undefined) // Reset CAPTCHA when switching modes
              }}
              className="text-[var(--color-text-muted)] hover:text-[var(--color-gold)] transition-colors text-sm font-medium"
            >
              {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}