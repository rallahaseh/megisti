'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSignIn, useSignUp } from '@clerk/nextjs'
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
  const { signIn } = useSignIn()
  const { signUp } = useSignUp()
  const startedRef = useRef(false)

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true

    const params = new URLSearchParams(window.location.search)
    const isSignUp = params.get('flow') === 'signup'
    // Clerk puts the link result in __clerk_status. Use it directly so the
    // page can answer even when the sign-in or sign-up resource is still loading.
    const linkStatus = params.get('__clerk_status')

    if (linkStatus === 'client_mismatch' || linkStatus === 'expired') {
      setStatus(linkStatus)
      return
    }
    if (linkStatus !== 'verified') {
      setStatus('failed')
      return
    }

    // The link was verified in this browser. Finish the flow and activate the session.
    const navigate = ({ decorateUrl }: { decorateUrl: (url: string) => string }) => {
      window.location.href = decorateUrl('/brands')
    }
    void (async () => {
      const { error } = isSignUp
        ? await signUp.finalize({ navigate })
        : await signIn.finalize({ navigate })
      setStatus(error ? 'failed' : 'verified')
    })()
  }, [signIn, signUp])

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
