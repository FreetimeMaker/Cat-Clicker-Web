import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

export const metadata: Metadata = {
    title: 'Cat Clicker',
    description:
        'Collect cats, unlock new cat pictures, and buy upgrades in the shop.',
    icons: {
        icon: [
            '/favicons/favicon.ico',
            {
                url: '/favicons/favicon-16x16.png',
                sizes: '16x16',
                type: 'image/png',
            },
            {
                url: '/favicons/favicon-32x32.png',
                sizes: '32x32',
                type: 'image/png',
            },
        ],
        apple: '/favicons/apple-touch-icon.png',
    },
    manifest: '/favicons/site.webmanifest',
}

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html lang="en">
            <head>
                <script src="https://bridge.playgama.com/v2/stable/playgama-bridge.js" />
            </head>
            <body>{children}</body>
        </html>
    )
}
