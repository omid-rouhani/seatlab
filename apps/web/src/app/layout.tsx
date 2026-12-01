import type { Metadata } from 'next';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'SeatLab | Make room for your next idea',
    template: '%s | SeatLab',
  },
  description:
    'Find hands-on engineering workshops, check seat availability and reserve your place with confidence.',
  applicationName: 'SeatLab',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'SeatLab',
    title: 'SeatLab | Make room for your next idea',
    description: 'Small groups. Practical workshops. A place to build together.',
  },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" dir="ltr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-5 focus:top-3 focus:rounded-md focus:bg-background focus:p-3 focus:outline-2 focus:outline-ring"
        >
          Skip to content
        </a>
        <SiteHeader />
        <noscript>
          <div className="mx-auto w-full max-w-6xl px-5 pt-5 sm:px-8">
            <Alert>
              <AlertTitle>JavaScript is needed to reserve seats</AlertTitle>
              <AlertDescription>
                You can browse workshops now. Enable JavaScript to sign in or make a reservation.
              </AlertDescription>
            </Alert>
          </div>
        </noscript>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
