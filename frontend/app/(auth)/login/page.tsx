'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Eye, EyeOff, ImagePlus, KeyRound, Palette } from 'lucide-react'
import { isClerkAPIResponseError } from '@clerk/nextjs/errors'
import { useSignIn } from '@clerk/nextjs'
import { AuthShell } from '@/components/auth/auth-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SegmentedControl } from '@/components/ui/segmented-control'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

type LoginMethod = 'password' | 'code'

function clerkMessage(err: unknown): string {
  if (isClerkAPIResponseError(err) && err.errors[0]?.longMessage) {
    return err.errors[0].longMessage
  }
  return 'Something went wrong. Please try again.'
}

export default function LoginPage() {
  const router = useRouter()
  const { signIn } = useSignIn()
  const [method, setMethod] = useState<LoginMethod>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const goToStudio = ({ decorateUrl }: { decorateUrl: (url: string) => string }) => {
    router.push(decorateUrl('/brands'))
    router.refresh()
  }

  async function handlePassword(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const { error: passwordError } = await signIn.password({ identifier: email, password })
      if (passwordError) {
        setError(clerkMessage(passwordError))
        return
      }
      if (signIn.status !== 'complete') {
        setError('Unable to complete sign-in. Please try again.')
        return
      }
      const { error: finalizeError } = await signIn.finalize({ navigate: goToStudio })
      if (finalizeError) setError(clerkMessage(finalizeError))
    } catch (err) {
      setError(clerkMessage(err))
    } finally {
      setLoading(false)
    }
  }

  async function handleCode(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      // Step 1: look up the account and email a code.
      if (!codeSent) {
        const { error: createError } = await signIn.create({ identifier: email })
        if (createError) {
          setError(clerkMessage(createError))
          return
        }

        const { error: sendError } = await signIn.emailCode.sendCode()
        if (sendError) {
          setError(clerkMessage(sendError))
          return
        }

        setCodeSent(true)
        return
      }

      // Step 2: verify the code and activate the session.
      const { error: verifyError } = await signIn.emailCode.verifyCode({ code })
      if (verifyError) {
        setError(clerkMessage(verifyError))
        return
      }
      if (signIn.status !== 'complete') {
        setError('Unable to complete sign-in. Please try again.')
        return
      }
      const { error: finalizeError } = await signIn.finalize({ navigate: goToStudio })
      if (finalizeError) setError(clerkMessage(finalizeError))
    } catch (err) {
      setError(clerkMessage(err))
    } finally {
      setLoading(false)
    }
  }

  async function resendCode() {
    setError(null)
    setLoading(true)
    try {
      const { error: sendError } = await signIn.emailCode.sendCode()
      if (sendError) setError(clerkMessage(sendError))
    } catch (err) {
      setError(clerkMessage(err))
    } finally {
      setLoading(false)
    }
  }

  function changeMethod(next: LoginMethod) {
    setMethod(next)
    setCodeSent(false)
    setCode('')
    setError(null)
  }

  function useDifferentEmail() {
    setCodeSent(false)
    setCode('')
    setError(null)
  }

  return (
    <AuthShell
      hero={
        <>
          Walk into <em className="text-[#6FB2C0]">your own studio.</em>
        </>
      }
      subcopy="Megisti remembers your brand — kit, colors, tone — and hands back platform-ready images."
      features={[
        { icon: Palette, label: 'Your kit, colors, and tone — remembered' },
        { icon: ImagePlus, label: 'Every image, sized for the platform' },
        { icon: KeyRound, label: 'Bring your own OpenAI or Gemini key' },
      ]}
    >
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-[22px] font-semibold tracking-tight">
            {codeSent ? 'Enter your code' : 'Log in'}
          </CardTitle>
          <CardDescription>
            {codeSent ? (
              <>
                We sent a 6-digit code to <strong className="text-foreground">{email}</strong>.
              </>
            ) : (
              'Enter your email and password, or we can email you a sign-in code.'
            )}
          </CardDescription>
        </CardHeader>
        <form onSubmit={method === 'password' ? handlePassword : handleCode}>
          <CardContent className="space-y-4">
            {error && (
              <div className="rounded-md bg-[color-mix(in_srgb,hsl(var(--destructive))_8%,white)] p-3 text-[13px] text-destructive">
                {error}
              </div>
            )}
            {!codeSent && (
              <SegmentedControl
                aria-label="Sign-in method"
                className="w-full"
                value={method}
                onChange={changeMethod}
                options={[
                  { value: 'password', label: 'Password' },
                  { value: 'code', label: 'Email me a code' },
                ]}
              />
            )}
            {codeSent ? (
              <div className="space-y-2">
                <Label htmlFor="code">Verification code</Label>
                <Input
                  id="code"
                  inputMode="numeric"
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value.trim())}
                  required
                  autoComplete="one-time-code"
                />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>
                {method === 'password' && (
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        autoComplete="current-password"
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading
                ? method === 'password'
                  ? 'Logging in…'
                  : codeSent
                    ? 'Verifying…'
                    : 'Sending code…'
                : method === 'password'
                  ? 'Log in'
                  : codeSent
                    ? 'Verify and log in'
                    : 'Email me a code'}
            </Button>
            {codeSent ? (
              <div className="flex w-full items-center justify-between text-[13px]">
                <button
                  type="button"
                  onClick={resendCode}
                  disabled={loading}
                  className="font-medium text-brand underline underline-offset-[2px] disabled:opacity-50"
                >
                  Resend code
                </button>
                <button
                  type="button"
                  onClick={useDifferentEmail}
                  className="text-muted-foreground underline underline-offset-[2px] hover:text-foreground"
                >
                  Use a different email
                </button>
              </div>
            ) : (
              <p className="text-center text-[12px] text-muted-foreground">
                Don&apos;t have an account?{' '}
                <Link href="/signup" className="font-medium text-brand underline underline-offset-[2px]">
                  Sign up
                </Link>
              </p>
            )}
          </CardFooter>
        </form>
      </Card>
    </AuthShell>
  )
}
