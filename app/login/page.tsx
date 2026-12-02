'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
// 1. Import the Turnstile component
import { Turnstile } from '@marsidev/react-turnstile' 

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)
  const [error, setError] = useState('')
  
  // 2. Add state to hold the CAPTCHA token
  const [captchaToken, setCaptchaToken] = useState<string | undefined>(undefined) 
  
  const router = useRouter()

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (isSignUp) {
      // 3. Pass the captchaToken in the options for signup
      const { error } = await supabase().auth.signUp({ 
        email, 
        password,
        options: { captchaToken } 
      })
      if (error) setError(error.message)
      else {
        setError('Account created! Check your email (and spam folder) for the confirmation link, then log in.')
        setIsSignUp(false)
      }
    } else {
      // 4. Pass the captchaToken in the options for login
      const { error } = await supabase().auth.signInWithPassword({ 
        email, 
        password,
        options: { captchaToken } 
      })
      if (error) setError(error.message)
      else router.push('/dashboard')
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
        <img
          src="/debate-bg.jpg"
          alt="Debate background"
          className="absolute inset-0 w-full h-full object-cover opacity-20"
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
                  <button onClick={handleResend} className="text-[var(--color-gold)] block ml-1 font-semibold">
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

            {/* 5. Add the Turnstile Widget here, right above the submit button */}
            <div className="flex justify-center my-2">
              <Turnstile
                siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
                onSuccess={(token) => setCaptchaToken(token)}
                onExpire={() => setCaptchaToken(undefined)}
              />
            </div>

            <Button
              type="submit"
              disabled={loading || !captchaToken} // 6. Disable button until CAPTCHA is solved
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
              <span className="px-2 bg-[var(--color-surface)] text-[var(--color-text-muted)]">or</span>
            </div>
          </div>

          {/* Google Sign In Button */}
          <div className="mt-6">
            <Button
              type="button"
              onClick={handleGoogle}
              className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-border)] transition-colors font-semibold py-2.5 rounded-lg flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12V15.5h5.92c-.25 1.37-1.03 2.53-2.2 3.3-1.03.68-2.37 1.1-3.72 1.1-2.88 0-5.33-1.95-6.2-4.57-.16-.5-.25-1.03-.25-1.58s.09-1.08.25-1.58C6.68 6.6 9.13 4.65 12 4.65c1.55 0 2.95.55 4.04 1.45l1.7.7.7-1.7c-1.35-1.15-3.4-1.85-5.74-1.85-3.73 0-6.9 2.22-8.4 5.45-.58 1.25-.9 2.62-.9 4.05s0.32 2.8.9 4.05c2.5 3.23 5.67 5.45 9.4 5.45 2.7 0 5-.9 6.65-2.45 1.8-1.7 2.85-4.2 2.85-7.05z"
                />
              </svg>
              Continue with Google
            </Button>
          </div>

          {/* Toggle Sign Up / Log In */}
          <div className="text-center mt-6">
            <button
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