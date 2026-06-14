import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    template: '%s · Bulletin',
    default: 'Team Bulletin Board',
  },
  description: 'Internal bulletin board for the team.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full font-sans text-slate-200 bg-surface antialiased">
        {children}
      </body>
    </html>
  )
}
