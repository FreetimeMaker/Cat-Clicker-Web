'use client'

import { useEffect, useRef, useState } from 'react'
import { achievements } from '../public/playgama-bridge-config.json'
import {
    initializeBridge,
    leaderboardId,
    type Bridge,
    type LeaderboardEntry,
} from './playgama'

type Save = {
    cats: number
    total: number
    cat: number
    click: number
    rate: number
    autoclickRemainder: number
    prices: number[]
    rewards?: Partial<Record<AchievementId, boolean>>
}

const achievementRewards = {
    first_autoclicker: 25,
    first_cats: 10,
    thousand_cats: 100,
    cat_fortune: 1_000,
    cat_millionaire: 100_000,
    growing_collection: 500,
    full_collection: 1_000_000_000,
} as const
type AchievementId = keyof typeof achievementRewards
const initial: Save = {
    cats: 0,
    total: 0,
    cat: 0,
    click: 1,
    rate: 0,
    autoclickRemainder: 0,
    prices: [25, 100, 400, 400, 800, 1600],
}
const storageKey = 'cat-clicker'
const imageAssets = './assets/images/'
const soundAssets = './assets/sounds/'
const maxUnlockPrice = Number.MAX_SAFE_INTEGER
const catUpgradeItem = 2
const shops = [
    ['Autoclicker 1', 'Buy Autoclicker 1', 75],
    ['Autoclicker 2', 'Buy Autoclicker 2', 300],
    ['Next Button', 'Buy Next Button', maxUnlockPrice],
    ['Autoclicker 3', 'Buy Autoclicker 3', 1200],
    ['Upgrade Cats per Click', 'Buy Upgrade', 21600],
    ['Upgrade Cats per Second', 'Buy Upgrade', 43200],
] as const

const extensions = [
    'jpg',
    'jpg',
    'jpg',
    'jpg',
    'jpg',
    'jpg',
    'jpg',
    'jpg',
    'jpg',
    'jpg',
    'png',
    'png',
    'jpg',
    'jpg',
    'jpeg',
    'webp',
    'jpg',
    'jpg',
    'webp',
    'jpg',
]
const achievementGoals = {
    first_autoclicker: ['autoclicker', 1],
    first_cats: ['total', 100],
    thousand_cats: ['total', 1_000],
    cat_fortune: ['total', 10_000],
    cat_millionaire: ['total', 1_000_000],
    growing_collection: ['collection', 5],
    full_collection: ['collection', extensions.length],
} as const

function achievementProgress(game: Save) {
    const stats = {
        autoclicker: Number(game.prices[0] > initial.prices[0]),
        total: game.total,
        collection: game.cat + 1,
    }
    return achievements.map((achievement) => {
        const id = achievement.id as keyof typeof achievementGoals
        const [stat, target] = achievementGoals[id]
        return {
            ...achievement,
            id,
            target,
            progress: Math.min(stats[stat], target),
        }
    })
}

const sizes = [
    [187.5, 208.5],
    [180, 120],
    [250, 166.5],
    [100, 150],
    [250, 150],
    [125, 166.75],
    [213, 142.25],
]

const wholeCats = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const compactCats = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })

function formatCats(value: number) {
    const suffix = ['', 'K', 'M', 'B', 'T']
    let i = 0
    while (value >= 1000 && i < suffix.length - 1) {
        value /= 1000
        i++
    }
    if (i === 0) return wholeCats.format(Math.floor(value))
    return compactCats.format(Math.floor(value * 10) / 10) + suffix[i]
}

const maxCats = Number.MAX_SAFE_INTEGER
const millisecondsPerSecond = 1000

function addCats(balance: number, amount: number) {
    return balance + Math.min(maxCats - balance, amount)
}

function earn(game: Save, amount: number): Save {
    if (!Number.isSafeInteger(amount) || amount <= 0) return game
    return {
        ...game,
        cats: addCats(game.cats, amount),
        total: addCats(game.total, amount),
    }
}

function accrue(game: Save, elapsedMs: number): Save {
    if (!game.rate || elapsedMs <= 0) return game
    // Keep fractional passive income separate from spendable whole Cats.
    const income =
        game.autoclickRemainder +
        game.rate * Math.min(elapsedMs, millisecondsPerSecond)
    return {
        ...earn(game, Math.floor(income / millisecondsPerSecond)),
        autoclickRemainder: income % millisecondsPerSecond,
    }
}

function isMaxed(game: Save, item: number) {
    return item === catUpgradeItem
        ? game.cat >= extensions.length - 1
        : game.prices[item] > shops[item][2]
}

function nextCatPrice(price: number, unlockedCatIndex: number) {
    const multiplier =
        unlockedCatIndex < 5
            ? 2
            : unlockedCatIndex < 10
              ? 2.5
              : unlockedCatIndex < 15
                ? 3
                : 3.5
    return Math.min(maxUnlockPrice, Math.ceil(price * multiplier))
}

const shopPriceScales = [1, 1, 1, 1]
for (let cat = shopPriceScales.length; cat < extensions.length; cat++) {
    shopPriceScales.push(nextCatPrice(shopPriceScales[cat - 1], cat))
}

function shopPrice(game: Save, item: number) {
    const base = game.prices[item]
    return item === catUpgradeItem
        ? base
        : Math.min(maxCats, base * shopPriceScales[game.cat])
}

function purchase(game: Save, item: number): Save {
    const shop = shops[item]
    const price = shopPrice(game, item)
    if (
        !shop ||
        !Number.isSafeInteger(price) ||
        price <= 0 ||
        isMaxed(game, item) ||
        price > game.cats
    )
        return game

    const next = { ...game, cats: game.cats - price, prices: [...game.prices] }
    switch (item) {
        case 0:
            next.rate += 1
            next.prices[item] += 25
            break
        case 1:
            next.rate += 2
            next.prices[item] += 100
            break
        case 2:
            next.cat++
            next.click *= 2
            next.rate *= 2
            next.prices[item] = nextCatPrice(price, next.cat)
            break
        case 3:
            next.rate += 4
            next.prices[item] += 400
            break
        case 4:
            next.click *= 2
            next.prices[item] *= 3
            break
        case 5:
            next.rate *= 2
            next.prices[item] *= 3
            break
    }
    return Number.isSafeInteger(next.click) &&
        next.rate <= maxCats / (millisecondsPerSecond + 1)
        ? next
        : game
}

function preloadBackground() {
    const image = new Image()
    image.src = `${imageAssets}background.jpg`
    return image.decode()
}

export default function Home() {
    const [game, setGame] = useState(initial)
    const latestSave = useRef(initial)
    const [ready, setReady] = useState(false)
    const [bridge, setBridge] = useState<Bridge>()
    const [startupError, setStartupError] = useState(false)
    const [storageAvailable, setStorageAvailable] = useState(false)
    const [paused, setPaused] = useState(false)
    const [muted, setMuted] = useState(false)
    const [platformAudio, setPlatformAudio] = useState(true)
    const [language, setLanguage] = useState<'en' | 'de'>('en')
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
        'game' | 'shop' | 'changelog' | 'leaderboard' | 'achievements'
    >('game')
    const shopScroll = useRef(0)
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
            setLanguage(
                sdk.platform.language?.split(/[-_]/)[0] === 'de' ? 'de' : 'en'
            )
            setMuted(stored?.[1] === 'true')
            setPlatformAudio(sdk.platform.isAudioEnabled)
            sdk.setGameLoadingProgress(50)
            setBridge(sdk)
            setPaused(sdk.platform.isPaused === true)
            setStorageAvailable(stored !== null)
            try {
                const saved = typeof data === 'string' ? JSON.parse(data) : data
                if (
                    saved &&
                    [
                        saved.cats,
                        saved.total,
                        saved.cat,
                        saved.click,
                        saved.rate,
                    ].every((n) => Number.isFinite(n) && n >= 0) &&
                    saved.cats <= maxCats &&
                    saved.total <= maxCats &&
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
                    const cats = Math.floor(saved.cats)
                    const total = Math.floor(saved.total)
                    const remainder = saved.autoclickRemainder
                    const restored: Save = {
                        ...saved,
                        cats,
                        total,
                        autoclickRemainder:
                            Number.isSafeInteger(remainder) &&
                            remainder >= 0 &&
                            remainder < millisecondsPerSecond
                                ? remainder
                                : Math.floor(
                                      (saved.cats - cats) *
                                          millisecondsPerSecond
                                  ),
                        rewards: Object.fromEntries(
                            Object.keys(achievementRewards).map((id) => [
                                id,
                                saved.rewards?.[id] === true,
                            ])
                        ),
                    }
                    latestSave.current = restored
                    setGame(restored)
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
        let saved = JSON.stringify(latestSave.current)
        let pending = false
        function save() {
            const current = JSON.stringify(latestSave.current)
            if (current === saved || pending) return
            pending = true
            void storage
                .set([storageKey], [current])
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

    useEffect(() => {
        if (!ready || paused || !game.rate) return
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
    }, [ready, paused, game.rate])

    useEffect(() => {
        if (game.rewards) saveNow.current?.()
    }, [game.rewards])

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
                ? { ...current, rewards, cats: addCats(current.cats, bonus) }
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
        const score = Math.floor(game.total)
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

    function closeScreen() {
        if (screen === 'leaderboard') {
            setScreen(leaderboardReturn.current)
            return
        }
        setScreen('game')
        if (screen === 'shop')
            void submitLeaderboardScore().catch(() => {
                // A failed submission can be retried at the next sync point.
            })
        if (
            screen === 'shop' &&
            firstAutoclicker &&
            bridge?.advertisement.isInterstitialSupported
        ) {
            bridge.advertisement.showInterstitial('shop_closed')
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
                board.type === 'native' && game.total >= 1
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
    const fullScore = `Cats: ${wholeCats.format(Math.floor(game.cats))}`

    if (!ready)
        return startupError ? (
            <p role="alert">
                Cat Clicker could not connect to Playgama. Reload to try again.
            </p>
        ) : null

    return (
        <main
            className={`game game--${screen}`}
            aria-label="Cat Clicker"
            inert={paused}

            onContextMenu={(event) => event.preventDefault()}
        >
            {screen === 'game' && (
                <button
                    className="playgama-mute"
                    lang={language}
                    type="button"
                    aria-pressed={muted}
                    onClick={toggleMute}
                >
                    {language === 'de' ? 'Stumm' : 'Mute'}
                </button>
            )}
            {screen === 'game' && !firstAutoclicker && (
                <p
                    className="playgama-hint"
                    lang={language}
                    style={{ top: `${52 + height / 9}%` }}
                >
                    {game.total < 1
                        ? language === 'de'
                            ? 'Tippe auf die Katze!'
                            : 'Tap the cat!'
                        : game.cats >= shopPrice(game, 0)
                          ? language === 'de'
                              ? 'Kaufe den ersten Autoclicker im Shop.'
                              : 'Buy your first autoclicker in the shop.'
                          : language === 'de'
                            ? `Sammle ${formatCats(shopPrice(game, 0))} Cats für den ersten Autoclicker.`
                            : `Earn ${formatCats(shopPrice(game, 0))} Cats for your first autoclicker.`}
                </p>
            )}
            {!storageAvailable && (
                <p className="bridge-notice" role="status">
                    Progress cannot be saved in this session.
                </p>
            )}
            {screen === 'game' && (
                <>
                    <span className="version">V1.0.0</span>
                    <span className="score" title={fullScore}>
                        {score}
                    </span>
                    <button
                        className="shop"
                        onClick={() => {
                            shopScroll.current = 0
                            setScreen('shop')
                        }}
                    >
                        Shop
                    </button>
                    <button
                        className="cat"
                        aria-label={`Cat ${cat + 1}`}
                        disabled={!ready}
                        onClick={() => {
                            setGame((state) => earn(state, state.click))
                            sound('Click')
                        }}
                        style={{
                            width: `${width / 8}%`,
                            height: `${height / 4.5}%`,
                        }}
                    >
                        <img
                            src={`${imageAssets}cat${cat + 1}.${extensions[cat]}`}
                            alt=""
                            draggable={false}
                        />
                    </button>
                    <nav className="game-links" aria-label="Game information">
                        <button
                            className="changelog"
                            onClick={() => setScreen('changelog')}
                        >
                            Changelog
                        </button>
                        <button
                            className="bridge-leaderboard achievements-button"
                            onClick={() => setScreen('achievements')}
                        >
                            Achievements
                        </button>
                        {bridge &&
                            bridge.leaderboards.type !== 'not_available' && (
                                <button
                                    className="bridge-leaderboard"
                                    onClick={() => void openLeaderboard()}
                                >
                                    Leaderboard
                                </button>
                            )}
                    </nav>
                </>
            )}
            {screen !== 'game' && screen !== 'shop' && (
                <button
                    className="icon close"
                    aria-label="Close"
                    onClick={closeScreen}
                >
                    <img src={`${imageAssets}close.png`} alt="" />
                </button>
            )}
            {screen === 'shop' && (
                <>
                    <div
                        className="shop-scroll"
                        role="region"
                        aria-label="Shop"
                        tabIndex={0}
                        ref={shopList}
                        onScroll={(event) => {
                            shopScroll.current = event.currentTarget.scrollTop
                        }}
                    >
                        <header className="shop-header">
                            <button
                                className="icon close"
                                aria-label="Close shop"
                                onClick={closeScreen}
                            >
                                <img src={`${imageAssets}close.png`} alt="" />
                            </button>
                        </header>
                        {bridge &&
                            bridge.leaderboards.type !== 'not_available' && (
                                <button
                                    className="bridge-leaderboard bridge-leaderboard--shop"
                                    disabled={boardBusy}
                                    onClick={() => void openLeaderboard()}
                                >
                                    Leaderboard
                                </button>
                            )}
                        <div className="items">
                            {shops.map(([label, buy], item) => {
                                const price = shopPrice(game, item)
                                const maxed = isMaxed(game, item)
                                return (
                                    <div
                                        key={item}
                                        className={`shop-item shop-item--${item}`}
                                    >
                                        <div
                                            title={
                                                maxed
                                                    ? undefined
                                                    : `${wholeCats.format(price)} Cats`
                                            }
                                        >
                                            {label}:{' '}
                                            {maxed
                                                ? 'Maxed out'
                                                : `${formatCats(price)} Cats`}
                                        </div>
                                        <button
                                            disabled={
                                                !ready ||
                                                maxed ||
                                                game.cats < price
                                            }
                                            onClick={() => {
                                                setGame((state) =>
                                                    purchase(state, item)
                                                )
                                                sound(
                                                    `Buy${Math.floor(item / 2) + 1}`
                                                )
                                            }}
                                        >
                                            {maxed ? 'Maxed out' : buy}
                                        </button>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                    <div className="shop-score" title={fullScore}>
                        {score}
                    </div>
                </>
            )}
            {screen === 'leaderboard' && (
                <section className="changes" aria-label="Leaderboard">
                    <h2>Leaderboard</h2>
                    <p role="status">
                        {boardStatus ||
                            (entries.length === 0
                                ? 'No scores to display.'
                                : '')}
                    </p>
                    <ol>
                        {entries.map((entry) => (
                            <li key={entry.id} value={entry.rank}>
                                {entry.name || 'Player'}:{' '}
                                {formatCats(entry.score)}
                            </li>
                        ))}
                    </ol>
                </section>
            )}
            {screen === 'changelog' && (
                <div className="changes">
                    <h1>V1.0.0</h1>
                    <h2>Changed</h2>
                    <ul>
                        <li>Initial Release of the Web Version.</li>
                    </ul>
                </div>
            )}
            {screen === 'achievements' && (
                <section className="changes" aria-label="Achievements">
                    <h2>Achievements</h2>
                    <p>
                        {
                            progress.filter(
                                (entry) => entry.progress >= entry.target
                            ).length
                        }{' '}
                        / {progress.length} unlocked
                    </p>
                    <ul>
                        {progress.map(
                            ({ id, name, description, progress, target }) => {
                                const reward = achievementRewards[id]
                                return (
                                    <li key={id}>
                                        <strong>{name}</strong> — {description}{' '}
                                        {progress >= target
                                            ? 'Unlocked'
                                            : `(${wholeCats.format(progress)} / ${wholeCats.format(target)})`}
                                        {reward
                                            ? ` · +${wholeCats.format(reward)} Cats${game.rewards?.[id] ? ' received' : ''}`
                                            : ''}
                                    </li>
                                )
                            }
                        )}
                    </ul>
                </section>
            )}
        </main>
    )
}
