'use client'

import { useEffect, useRef, useState } from 'react'
import { restoreCafeServed } from './cafe'
import { restoreSideProgress } from './side-worlds'
import {
    automationIntervalMs,
    restoreResearch,
    runAutomation,
} from './research'
import {
    initializeBridge,
    leaderboardId,
    type Bridge,
    type LeaderboardEntry,
} from './playgama'

import {
    type Save,
    type BuyAmount,
    initial,
    storageKey,
    imageAssets,
    soundAssets,
    extensions,
    sizes,
    achievementProgress,
    achievementRewards,
    maxCats,
    millisecondsPerSecond,
    catsValue,
    boundedCats,
    restoreCats,
    accrue,
    effectiveRate,
    restorePrestigeNodes,
    restoreRoomDecor,
    maxPrestige,
    maxIncomeRank,
    restoreGenerators,
    offlineEarnings,
    earn,
    formatCats,
    wholeCats,
    shops,
    runCatAutomation,
} from './game-model'

function preloadBackground() {
    const image = new Image()
    image.src = `${imageAssets}background.jpg`
    return image.decode()
}

export function useCatClicker() {
    const [game, setGame] = useState(initial)
    const [visitor, setVisitor] = useState<'waiting' | 'available' | 'boosted'>(
        'waiting'
    )
    const [confirmPrestige, setConfirmPrestige] = useState(false)
    const [offlineGain, setOfflineGain] = useState(0)
    const visitorClock = useRef({ phase: visitor, remaining: 45_000 })
    const latestSave = useRef(initial)
    const [ready, setReady] = useState(false)
    const [bridge, setBridge] = useState<Bridge>()
    const [startupError, setStartupError] = useState(false)
    const [storageAvailable, setStorageAvailable] = useState(false)
    const [paused, setPaused] = useState(false)
    const [muted, setMuted] = useState(false)
    const [platformAudio, setPlatformAudio] = useState(true)
    const [entries, setEntries] = useState<LeaderboardEntry[]>([])
    const [boardStatus, setBoardStatus] = useState('')
    const [boardBusy, setBoardBusy] = useState(false)
    const leaderboardReturn = useRef<'game' | 'shop'>('game')
    const lastSubmittedScore = useRef(0)
    const scoreSubmission = useRef<Promise<void> | undefined>(undefined)
    const activeAudio = useRef(new Set<HTMLAudioElement>())
    const readySent = useRef(false)
    const unlocked = useRef(new Set<string>())
    const [screen, setScreen] = useState<
        | 'game'
        | 'shop'
        | 'changelog'
        | 'leaderboard'
        | 'research'
        | 'achievements'
        | 'prestige'
    >('game')
    const shopScroll = useRef(0)
    // Kept here, not in the shop screen, so it survives switching screens.
    const [buyAmount, setBuyAmount] = useState<BuyAmount>(1)
    const shopList = useRef<HTMLDivElement>(null)
    useEffect(() => {
        if (screen === 'shop' && shopList.current)
            shopList.current.scrollTop = shopScroll.current
    }, [screen])

    useEffect(() => {
        let active = true
        async function start() {
            const sdk = await initializeBridge()
            const stored = await sdk.storage
                .get([storageKey, 'cat-clicker-muted'])
                .catch(() => null)
            const data = stored?.[0]
            if (!active) return
            setMuted(stored?.[1] === 'true')
            setPlatformAudio(
                sdk.platform.id === 'mock' || sdk.platform.isAudioEnabled
            )
            sdk.setGameLoadingProgress(50)
            setBridge(sdk)
            setPaused(sdk.platform.isPaused === true)
            setStorageAvailable(stored !== null)
            try {
                const saved = typeof data === 'string' ? JSON.parse(data) : data
                const savedCats = restoreCats(saved?.cats)
                const savedTotal = restoreCats(saved?.total)
                if (
                    saved &&
                    savedCats &&
                    savedTotal &&
                    [saved.cat, saved.click, saved.rate].every(
                        (n) => Number.isFinite(n) && n >= 0
                    ) &&
                    Number.isSafeInteger(saved.cat) &&
                    Number.isSafeInteger(saved.click) &&
                    Number.isSafeInteger(saved.rate) &&
                    saved.rate <= maxCats / (millisecondsPerSecond + 1) &&
                    saved.cat < extensions.length &&
                    saved.click >= 1 &&
                    Array.isArray(saved.prices) &&
                    saved.prices.length === shops.length &&
                    saved.prices.every(
                        (n: unknown) =>
                            typeof n === 'number' &&
                            Number.isSafeInteger(n) &&
                            n > 0
                    )
                ) {
                    const cats = savedCats.floor().toString()
                    const total = savedTotal.floor().toString()
                    const remainder = saved.autoclickRemainder
                    const prestige = Number.isSafeInteger(saved.prestige)
                        ? Math.max(0, Math.min(maxPrestige, saved.prestige))
                        : 0
                    const cafeServed = restoreCafeServed(saved.cafeServed)
                    const sideProgress = restoreSideProgress(saved.sideProgress)
                    const restored: Save = {
                        ...saved,
                        incomeRank: Number.isSafeInteger(saved.incomeRank)
                            ? Math.max(
                                  0,
                                  Math.min(maxIncomeRank, saved.incomeRank)
                              )
                            : 0,
                        research: restoreResearch(saved.research),
                        prestige,
                        prestigeNodes: restorePrestigeNodes(
                            saved.prestigeNodes,
                            prestige
                        ),
                        generators: restoreGenerators(saved.generators),
                        cafeServed,
                        sideProgress,
                        roomDecor: restoreRoomDecor(
                            saved.roomDecor,
                            total,
                            cafeServed,
                            sideProgress
                        ),
                        purr: undefined,
                        cats,
                        total,
                        autoclickRemainder:
                            Number.isSafeInteger(remainder) &&
                            remainder >= 0 &&
                            remainder < millisecondsPerSecond
                                ? remainder
                                : Math.floor(
                                      savedCats.minus(cats).toNumber() *
                                          millisecondsPerSecond
                                  ),
                        rewards: Object.fromEntries(
                            Object.keys(achievementRewards).map((id) => [
                                id,
                                saved.rewards?.[id] === true,
                            ])
                        ),
                    }
                    const away = offlineEarnings(restored, Date.now())
                    const welcomed = earn(restored, away)
                    if (welcomed !== restored) {
                        setOfflineGain(away)
                        // Persist right away so a quick reload cannot pay out twice.
                        void sdk.storage
                            .set(
                                [storageKey],
                                [
                                    JSON.stringify({
                                        ...welcomed,
                                        lastSeen: Date.now(),
                                    }),
                                ]
                            )
                            .catch(() => {})
                    }
                    latestSave.current = welcomed
                    setGame(welcomed)
                }
            } catch {
                /* Ignore corrupt saves. */
            }
            const image = new Image()
            image.src = `${imageAssets}cat${Math.min(latestSave.current.cat, extensions.length - 1) + 1}.${extensions[Math.min(latestSave.current.cat, extensions.length - 1)]}`
            await Promise.allSettled([image.decode(), preloadBackground()])
            if (active) setReady(true)
        }
        void start().catch(() => {
            if (active) setStartupError(true)
        })
        return () => {
            active = false
        }
    }, [])

    useEffect(() => {
        if (!ready || !bridge || readySent.current) return
        const frame = requestAnimationFrame(() => {
            bridge.setGameLoadingProgress(100)
            bridge.platform.sendMessage('game_ready')
            readySent.current = true
        })
        return () => cancelAnimationFrame(frame)
    }, [ready, bridge])

    useEffect(() => {
        if (!bridge) return
        const audio = activeAudio.current
        const stopAudio = () => {
            for (const clip of audio) clip.pause()
            audio.clear()
        }
        const pause = (value: boolean) => {
            setPaused(value)
            if (value) stopAudio()
        }
        const audioState = (enabled: boolean) => {
            if (bridge.platform.id === 'mock') return
            setPlatformAudio(enabled)
            if (!enabled) stopAudio()
        }
        const visibility = () => {
            if (document.hidden) stopAudio()
        }
        const { PAUSE_STATE_CHANGED, AUDIO_STATE_CHANGED } = bridge.EVENT_NAME
        bridge.platform.on(PAUSE_STATE_CHANGED, pause)
        bridge.platform.on(AUDIO_STATE_CHANGED, audioState)
        document.addEventListener('visibilitychange', visibility)
        return () => {
            bridge.platform.off(PAUSE_STATE_CHANGED, pause)
            bridge.platform.off(AUDIO_STATE_CHANGED, audioState)
            document.removeEventListener('visibilitychange', visibility)
            stopAudio()
        }
    }, [bridge])

    useEffect(() => {
        latestSave.current = game
    }, [game])

    const saveNow = useRef<(() => void) | undefined>(undefined)
    useEffect(() => {
        if (!ready || !bridge || !storageAvailable) return
        const storage = bridge.storage
        let saved = JSON.stringify({ ...latestSave.current, purr: undefined })
        let pending = false
        function save() {
            const current = JSON.stringify({
                ...latestSave.current,
                purr: undefined,
            })
            if (current === saved || pending) return
            pending = true
            // lastSeen lets the next session pay out offline earnings.
            const stamped = JSON.stringify({
                ...latestSave.current,
                purr: undefined,
                lastSeen: Date.now(),
            })
            void storage
                .set([storageKey], [stamped])
                .then(() => {
                    saved = current
                })
                .catch(() => {})
                .finally(() => {
                    pending = false
                })
        }
        saveNow.current = save
        const timer = window.setInterval(save, 15000)
        window.addEventListener('pagehide', save)
        document.addEventListener('visibilitychange', save)
        return () => {
            saveNow.current = undefined
            window.clearInterval(timer)
            window.removeEventListener('pagehide', save)
            document.removeEventListener('visibilitychange', save)
        }
    }, [ready, bridge, storageAvailable])

    const passiveRate = effectiveRate(game)
    useEffect(() => {
        if (!ready || paused || !passiveRate) return
        let frame = 0
        let previous: number | undefined

        function tick(now: number) {
            if (document.hidden) return
            if (previous !== undefined) {
                const elapsedMs = Math.floor(now) - Math.floor(previous)
                setGame((state) => accrue(state, elapsedMs))
            }
            previous = now
            frame = requestAnimationFrame(tick)
        }

        function syncVisibility() {
            cancelAnimationFrame(frame)
            previous = undefined
            if (!document.hidden) frame = requestAnimationFrame(tick)
        }

        syncVisibility()
        document.addEventListener('visibilitychange', syncVisibility)
        return () => {
            cancelAnimationFrame(frame)
            document.removeEventListener('visibilitychange', syncVisibility)
        }
    }, [ready, paused, passiveRate])

    useEffect(() => {
        if (
            !ready ||
            paused ||
            confirmPrestige ||
            !Object.values(game.research?.automation ?? {}).some(Boolean)
        )
            return
        const timer = window.setInterval(() => {
            if (document.hidden) return
            const now = Date.now()
            setGame((state) => {
                if (!state.research) return state
                const research = runAutomation(state.research, now)
                return runCatAutomation(
                    research === state.research ? state : { ...state, research }
                )
            })
        }, automationIntervalMs)
        return () => window.clearInterval(timer)
    }, [ready, paused, confirmPrestige, game.research?.automation])

    useEffect(() => {
        if (game.rewards) saveNow.current?.()
    }, [game.rewards])

    useEffect(() => {
        saveNow.current?.()
    }, [
        game.prestige,
        game.prestigeNodes,
        game.roomDecor,
        game.cafeServed,
        game.sideProgress,
    ])

    const purrUntil = game.purr?.until
    useEffect(() => {
        if (!purrUntil) return
        const timer = window.setTimeout(
            () => {
                setGame((state) =>
                    state.purr?.until === purrUntil
                        ? { ...state, purr: undefined }
                        : state
                )
            },
            Math.max(0, purrUntil - Date.now())
        )
        return () => window.clearTimeout(timer)
    }, [purrUntil])

    useEffect(() => {
        if (!ready || paused || screen !== 'game' || confirmPrestige) return
        const delays = { waiting: 45_000, available: 10_000, boosted: 15_000 }
        const clock = visitorClock.current
        if (clock.phase !== visitor) {
            clock.phase = visitor
            clock.remaining = delays[visitor]
        }
        const timer = window.setInterval(() => {
            if (document.hidden) return
            clock.remaining -= 250
            if (clock.remaining > 0) return
            window.clearInterval(timer)
            setVisitor(visitor === 'waiting' ? 'available' : 'waiting')
        }, 250)
        return () => window.clearInterval(timer)
    }, [ready, paused, screen, visitor, confirmPrestige])

    const firstAutoclicker = game.prices[0] > initial.prices[0]
    const progress = achievementProgress(game)
    const earnedIds = progress
        .filter(({ progress, target }) => progress >= target)
        .map(({ id }) => id)
        .join(',')
    useEffect(() => {
        if (!ready || !earnedIds) return
        setGame((current) => {
            const rewards = { ...current.rewards }
            let bonus = 0
            for (const { id, progress, target } of achievementProgress(
                current
            )) {
                if (progress < target || rewards[id] === true) continue
                rewards[id] = true
                bonus += achievementRewards[id]
            }
            return bonus
                ? {
                      ...current,
                      rewards,
                      cats: catsValue(current.cats).plus(bonus).toString(),
                  }
                : current
        })
    }, [ready, earnedIds])
    useEffect(() => {
        if (!ready || !bridge || !earnedIds) return
        const sdk = bridge
        let active = true
        async function syncAchievements() {
            const known = await sdk.achievements.getAchievements()
            if (!active) return
            for (const achievement of known)
                if (achievement.unlocked) unlocked.current.add(achievement.id)
            for (const id of earnedIds.split(',')) {
                if (unlocked.current.has(id)) continue
                unlocked.current.add(id)
                void sdk.achievements.unlock(id).catch(() => {
                    unlocked.current.delete(id)
                })
            }
        }
        void syncAchievements().catch(() => {})
        return () => {
            active = false
        }
    }, [ready, bridge, earnedIds])

    function sound(file: string) {
        if (!platformAudio || muted || paused || document.hidden) return
        const clip = new Audio(`${soundAssets}${file}.mp3`)
        activeAudio.current.add(clip)
        const done = () => {
            activeAudio.current.delete(clip)
        }
        clip.addEventListener('ended', done, { once: true })
        void clip.play().catch(done)
    }

    function toggleMute() {
        const next = !muted
        setMuted(next)
        if (next) {
            for (const clip of activeAudio.current) clip.pause()
            activeAudio.current.clear()
        }
        if (storageAvailable)
            void bridge?.storage
                .set(['cat-clicker-muted'], [String(next)])
                .catch(() => {})
    }

    async function submitLeaderboardScore() {
        const board = bridge?.leaderboards
        const score = Math.floor(boundedCats(game.total))
        if (
            !board ||
            board.type === 'not_available' ||
            !Number.isSafeInteger(score) ||
            score <= lastSubmittedScore.current
        )
            return
        const previous = scoreSubmission.current
        const submission = (previous ?? Promise.resolve())
            .catch(() => {})
            .then(async () => {
                if (score <= lastSubmittedScore.current) return
                await board.setScore(leaderboardId, score)
                lastSubmittedScore.current = score
            })
        scoreSubmission.current = submission
        try {
            await submission
        } finally {
            if (scoreSubmission.current === submission)
                scoreSubmission.current = undefined
        }
    }

    const closedPanels = useRef(0)

    function closeScreen() {
        if (screen === 'game') return
        setScreen(screen === 'leaderboard' ? leaderboardReturn.current : 'game')
        if (screen === 'shop')
            void submitLeaderboardScore().catch(() => {
                // A failed submission can be retried at the next sync point.
            })
        closedPanels.current += 1
        if (
            closedPanels.current % 3 === 0 &&
            bridge?.advertisement.isInterstitialSupported
        ) {
            bridge.advertisement.showInterstitial('panel_closed')
        }
    }

    async function openLeaderboard() {
        if (
            !bridge ||
            boardBusy ||
            paused ||
            bridge.leaderboards.type === 'not_available'
        )
            return
        const board = bridge.leaderboards
        leaderboardReturn.current = screen === 'shop' ? 'shop' : 'game'
        setScreen('leaderboard')
        setBoardBusy(true)
        setBoardStatus('Loading…')
        setEntries([])
        try {
            await submitLeaderboardScore()
            if (board.type === 'in_game')
                setEntries((await board.getEntries(leaderboardId)).slice(0, 10))
            if (board.type === 'native_popup')
                await board.showNativePopup(leaderboardId)
            setBoardStatus(
                board.type === 'native' && catsValue(game.total).gte(1)
                    ? 'Score submitted.'
                    : ''
            )
        } catch {
            setBoardStatus(
                'The leaderboard could not be updated. Please try again.'
            )
        } finally {
            setBoardBusy(false)
        }
    }

    const cat = Math.min(game.cat, extensions.length - 1)
    const [width, height] = sizes[cat] ?? [200, 200]
    const score = `Cats: ${formatCats(game.cats)}`
    const fullScore = `Cats: ${catsValue(game.cats).e < 21 ? wholeCats.format(BigInt(catsValue(game.cats).toFixed(0))) : formatCats(game.cats)}`

    return {
        game,
        setGame,
        ready,
        bridge,
        startupError,
        storageAvailable,
        paused,
        muted,
        entries,
        boardStatus,
        boardBusy,
        screen,
        setScreen,
        shopList,
        shopScroll,
        buyAmount,
        setBuyAmount,
        visitor,
        setVisitor,
        confirmPrestige,
        setConfirmPrestige,
        offlineGain,
        setOfflineGain,
        firstAutoclicker,
        progress,
        toggleMute,
        closeScreen,
        openLeaderboard,
        sound,
        cat,
        width,
        height,
        score,
        fullScore,
    }
}
