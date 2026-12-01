import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import React from 'react'

import { Toaster } from '@/components/signature-generator/ui/sonner'
import { TooltipProvider } from '@/components/signature-generator/ui/tooltip'
import { InitTheme } from '@/providers/Theme/InitTheme'
import { cn } from '@/utilities/ui'

import './signature-generator.css'

/**
 * Root layout for the Signature Generator. It emits its own <html>/<body>, so this is a
 * separate document tree from the rest of the intranet: none of (frontend)/globals.css or the
 * shared header applies. Same arrangement as app/security-quiz and app/audit. The only things
 * shared with the intranet are the sign-in (lib/signature-generator/auth.ts) and the visitor's
 * saved light/dark choice (InitTheme).
 *
 * The middleware already sends anyone without a session to /login, so every page here can
 * assume a signed-in visitor.
 */
export const metadata: Metadata = {
  title: 'Email Signature Generator | CTG Intranet',
  description: 'Create your email signature',
}

export default function SignatureGeneratorLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" suppressHydrationWarning className={cn('font-sans', GeistSans.variable)}>
      <head>
        <InitTheme />
        <link href="/ctg-icon.png" rel="icon" type="image/png" sizes="100x100" />
      </head>
      <body className="antialiased">
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  )
}
