import type { NextConfig } from 'next'
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants'

export default function config(phase: string): NextConfig {
    return {
        output: 'export',
        // The relative prefix keeps the static export portable (Playgama, GitHub
        // Pages), but it stops the dev server's client from hydrating.
        assetPrefix: phase === PHASE_DEVELOPMENT_SERVER ? undefined : './',
    }
}
