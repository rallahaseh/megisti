'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ImagePlus, KeyRound, Palette } from 'lucide-react'
import { isClerkAPIResponseError } from '@clerk/nextjs/errors'
import { useSignUp } from '@clerk/nextjs'
import { AuthShell } from '@/components/auth/auth-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

function clerkMessage(err: unknown): string {
  if (isClerkAPIResponseError(err) && err.errors[0]?.longMessage) {
    return err.errors[0].longMessage
  }
  return 'Something went wrong. Please try again.'
}

export default function SignUpPage() {
  const router = useRouter()
  const { signUp } = useSignUp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const goToStudio = ({ decorateUrl }: { decorateUrl: (url: string) => string }) => {
    router.push(decorateUrl('/brands'))
    router.refresh()
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      // Step 1: create the account and email a code.
      if (!codeSent) {
        const { error: passwordError } = await signUp.password({ emailAddress: email, password })
        if (passwordError) {
          setError(clerkMessage(passwordError))
          return
        }

        const { error: sendError } = await signUp.verifications.sendEmailCode()
        if (sendError) {
          setError(clerkMessage(sendError))
          return
        }

        setCodeSent(true)
        return
      }

      // Step 2: verify the code and activate the session.
      const { error: verifyError } = await signUp.verifications.verifyEmailCode({ code })
      if (verifyError) {
        setError(clerkMessage(verifyError))
        return
      }
      if (signUp.status !== 'complete') {
        setError('Unable to complete sign-up. Please try again.')
        return
      }

      const { error: finalizeError } = await signUp.finalize({ navigate: goToStudio })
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
      const { error: sendError } = await signUp.verifications.sendEmailCode()
      if (sendError) setError(clerkMessage(sendError))
    } catch (err) {
      setError(clerkMessage(err))
    } finally {
      setLoading(false)
    }
  }

  function useDifferentEmail() {
    setCodeSent(false)
    setCode('')
    setError(null)
  }

  const hero = codeSent ? (
    <>
      Your studio is <em className="text-[#6FB2C0]">almost open.</em>
    </>
  ) : (
    <>
      Give your brand <em className="text-[#6FB2C0]">vision.</em>
    </>
  )

  return (
    <AuthShell
      hero={hero}
      subcopy="One warm interview, your own keys, and every asset sized for the platform."
      features={[
        { icon: Palette, label: 'One warm interview, then you’re set' },
        { icon: KeyRound, label: 'Bring your own OpenAI or Gemini key' },
        { icon: ImagePlus, label: 'Every preset, sized correctly' },
      ]}
    >
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-[22px] font-semibold tracking-tight">
            {codeSent ? 'Enter your code' : 'Create an account'}
          </CardTitle>
          <CardDescription>
            {codeSent ? (
              <>
                We sent a 6-digit code to <strong className="text-foreground">{email}</strong>.
              </>
            ) : (
              'Enter your email and password to get started.'
            )}
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <div className="rounded-md bg-[color-mix(in_srgb,hsl(var(--destructive))_8%,white)] p-3 text-[13px] text-destructive">
                {error}
              </div>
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
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                  />
                  <p className="text-[12px] text-muted-foreground">At least 8 characters.</p>
                </div>
              </>
            )}
            <div id="clerk-captcha" />
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading
                ? codeSent
                  ? 'Verifying…'
                  : 'Creating account…'
                : codeSent
                  ? 'Verify and continue'
                  : 'Sign up'}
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
                Already have an account?{' '}
                <Link href="/login" className="font-medium text-brand underline underline-offset-[2px]">
                  Log in
                </Link>
              </p>
            )}
          </CardFooter>
        </form>
      </Card>
    </AuthShell>
  )
}
