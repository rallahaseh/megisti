'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useClerk, useSignIn, useSignUp } from '@clerk/nextjs'
import { AuthShell } from '@/components/auth/auth-shell'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ImagePlus, KeyRound, Palette } from 'lucide-react'

type VerifyStatus = 'loading' | 'verified' | 'expired' | 'client_mismatch' | 'failed'

export default function VerifyEmailLinkPage() {
  const [status, setStatus] = useState<VerifyStatus>('loading')
  const { loaded } = useClerk()
  const { signIn } = useSignIn()
  const { signUp } = useSignUp()
  const startedRef = useRef(false)

  useEffect(() => {
    if (!loaded || startedRef.current) return
    startedRef.current = true

    const navigate = ({ decorateUrl }: { decorateUrl: (url: string) => string }) => {
      window.location.href = decorateUrl('/brands')
    }

    async function verify() {
      const isSignUp = new URLSearchParams(window.location.search).get('flow') === 'signup'

      if (isSignUp) {
        const { error } = await signUp.verifications.waitForEmailLinkVerification()
        const linkStatus = signUp.verifications.emailLinkVerification?.status
        if (error || linkStatus !== 'verified') {
          setStatus(linkStatus === 'expired' || linkStatus === 'client_mismatch' ? linkStatus : 'failed')
          return
        }
        if (signUp.status !== 'complete') return setStatus('failed')
        const { error: finalizeError } = await signUp.finalize({ navigate })
        setStatus(finalizeError ? 'failed' : 'verified')
        return
      }

      const { error } = await signIn.emailLink.waitForVerification()
      const linkStatus = signIn.emailLink.verification?.status
      if (error || linkStatus !== 'verified') {
        setStatus(linkStatus === 'expired' || linkStatus === 'client_mismatch' ? linkStatus : 'failed')
        return
      }
      if (signIn.status !== 'complete') return setStatus('failed')
      const { error: finalizeError } = await signIn.finalize({ navigate })
      setStatus(finalizeError ? 'failed' : 'verified')
    }

    void verify()
  }, [loaded, signIn, signUp])

  const copy = {
    loading: {
      title: 'Verifying your email',
      description: 'Hang on while we confirm that link.',
    },
    verified: {
      title: 'You are signed in',
      description: 'Continue to your studio, or close this tab if you already have one open.',
    },
    expired: {
      title: 'This link has expired',
      description: 'Request a new sign-in or sign-up link and try again.',
    },
    client_mismatch: {
      title: 'Open this on the original tab',
      description:
        'Email links only work on the same device and browser you started from. Go back to that tab, or request a new link there.',
    },
    failed: {
      title: 'We could not verify that link',
      description: 'Request a new link from the login page and try again.',
    },
  }[status]

  return (
    <AuthShell
      hero={
        <>
          Almost <em className="text-[#6FB2C0]">there.</em>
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
          <CardTitle className="text-[22px] font-semibold tracking-tight">{copy.title}</CardTitle>
          <CardDescription>{copy.description}</CardDescription>
        </CardHeader>
        {status !== 'loading' && (
          <>
            <CardFooter>
              <Button asChild size="lg" className="w-full">
                <Link href={status === 'verified' ? '/brands' : '/login'}>
                  {status === 'verified' ? 'Go to your studio' : 'Back to login'}
                </Link>
              </Button>
            </CardFooter>
          </>
        )}
      </Card>
    </AuthShell>
  )
}
