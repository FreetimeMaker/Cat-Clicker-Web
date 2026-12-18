import { version } from '../package.json'

export type LeaderboardEntry = {
    id: string
    name?: string
    rank: number
    score: number
}

export type Bridge = {
    initialize(): Promise<unknown>
    gameVersion: string
    advertisement: {
        isInterstitialSupported: boolean
        showInterstitial(placement: string): void
    }
    setGameLoadingProgress(percent: number): void
    EVENT_NAME: { AUDIO_STATE_CHANGED: string; PAUSE_STATE_CHANGED: string }
    platform: {
        id: string
        language: string
        isAudioEnabled: boolean
        isPaused?: boolean
        on(event: string, listener: (value: boolean) => void): void
        off(event: string, listener: (value: boolean) => void): void
        sendMessage(message: 'game_ready'): void
    }
    storage: {
        get(keys: string[]): Promise<(string | null)[]>
        set(keys: string[], values: string[]): Promise<unknown>
    }
    achievements: {
        getAchievements(): Promise<{ id: string; unlocked: boolean }[]>
        unlock(id: string): Promise<unknown>
    }
    leaderboards: {
        type: 'not_available' | 'native' | 'native_popup' | 'in_game'
        setScore(id: string, score: number): Promise<unknown>
        getEntries(id: string): Promise<LeaderboardEntry[]>
        showNativePopup(id: string): Promise<unknown>
    }
}

export const leaderboardId = 'total_cats'
let startup: Promise<Bridge> | undefined

export function initializeBridge() {
    return (startup ??= (async () => {
        const host = window as Window & {
            bridge?: Bridge
            playgamaStartup?: Promise<unknown>
        }
        const bridge = host.bridge
        if (!bridge) throw new Error('Playgama Bridge did not load')
        if (!host.playgamaStartup) bridge.gameVersion = version
        await (host.playgamaStartup ?? bridge.initialize())
        bridge.setGameLoadingProgress(0)
        return bridge
    })())
}
