'use client'

import { useEffect, useRef, useState } from 'react'

type Save = {
    cats: number
    total: number
    cat: number
    click: number
    rate: number
    prices: number[]
}
const initial: Save = {
    cats: 0,
    total: 0,
    cat: 0,
    click: 1,
    rate: 0,
    prices: [25, 100, 400, 400, 800, 1600],
}
const storageKey = 'cat-clicker'
const imageAssets = '/assets/images/'
const soundAssets = '/assets/sounds/'
const shops = [
    ['Autoclicker 1', 'Buy Autoclicker 1', 75],
    ['Autoclicker 2', 'Buy Autoclicker 2', 300],
    ['Next Button', 'Buy Next Button', 209715200],
    ['Autoclicker 3', 'Buy Autoclicker 3', 1200],
    ['Upgrade Cats per Click', 'Buy Upgrade', 21600],
    ['Upgrade Cats per Second', 'Buy Upgrade', 43200],
] as const
const pages = [
    [0, 1],
    [2, 3],
    [4, 5],
]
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

function earn(game: Save, amount: number): Save {
    return { ...game, cats: game.cats + amount, total: game.total + amount }
}

function purchase(game: Save, item: number): Save {
    const price = game.prices[item]
    if (price > shops[item][2] || price > game.cats) return game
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
            next.prices[item] *= 2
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
    return next
}

function sound(file: string) {
    void new Audio(`${soundAssets}${file}.wav`).play().catch(() => {})
}

export default function Home() {
    const [game, setGame] = useState(initial)
    const latestSave = useRef(initial)
    const [ready, setReady] = useState(false)
    const [screen, setScreen] = useState<'game' | 'shop' | 'changelog'>('game')
    const [page, setPage] = useState(0)

    useEffect(() => {
        try {
            const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
            if (
                saved &&
                [
                    saved.cats,
                    saved.total,
                    saved.cat,
                    saved.click,
                    saved.rate,
                ].every((n) => Number.isFinite(n) && n >= 0) &&
                Number.isInteger(saved.cat) &&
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
            )
                setGame(saved)
        } catch {
            /* Ignore corrupt or inaccessible saves. */
        }
        setReady(true)
    }, [])

    useEffect(() => {
        latestSave.current = game
    }, [game])

    useEffect(() => {
        if (!ready) return
        let saved: Save | undefined
        function save() {
            const current = latestSave.current
            if (current === saved) return
            try {
                localStorage.setItem(storageKey, JSON.stringify(current))
                saved = current
            } catch {
                /* Storage may be unavailable. */
            }
        }
        const timer = window.setInterval(save, 1000)
        window.addEventListener('pagehide', save)
        document.addEventListener('visibilitychange', save)
        return () => {
            window.clearInterval(timer)
            window.removeEventListener('pagehide', save)
            document.removeEventListener('visibilitychange', save)
        }
    }, [ready])

    useEffect(() => {
        if (!ready || !game.rate) return
        let frame = 0
        let previous: number | undefined

        function tick(now: number) {
            if (document.hidden) return
            if (previous !== undefined) {
                const seconds = (now - previous) / 1000
                setGame((state) => earn(state, state.rate * seconds))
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
    }, [ready, game.rate])

    const cat = Math.min(game.cat, extensions.length - 1)
    const [width, height] = sizes[cat] ?? [200, 200]
    const score = `Cats: ${formatCats(game.cats)}`
    const fullScore = `Cats: ${wholeCats.format(Math.floor(game.cats))}`

    return (
        <main className={`game game--${screen}`} aria-label="Cat Clicker">
            {screen === 'game' && (
                <>
                    <span className="version">V1.0.0</span>
                    <span className="score" title={fullScore}>
                        {score}
                    </span>
                    <button
                        className="shop"
                        onClick={() => {
                            setPage(0)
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
                    <button
                        className="changelog"
                        onClick={() => setScreen('changelog')}
                    >
                        Changelog
                    </button>
                </>
            )}
            {screen !== 'game' && (
                <button
                    className="icon close"
                    aria-label="Close"
                    onClick={() => setScreen('game')}
                >
                    <img src={`${imageAssets}close.png`} alt="" />
                </button>
            )}
            {screen === 'shop' && (
                <>
                    <div className="items">
                        {pages[page].map((item) => {
                            const [label, buy, limit] = shops[item]
                            const price = game.prices[item]
                            const maxed = price > limit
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
                                            !ready || maxed || game.cats < price
                                        }
                                        onClick={() => {
                                            setGame((state) =>
                                                purchase(state, item)
                                            )
                                            sound(`Buy${page + 1}`)
                                        }}
                                    >
                                        {maxed ? 'Maxed out' : buy}
                                    </button>
                                </div>
                            )
                        })}
                    </div>
                    {page > 0 && (
                        <button
                            className="icon previous"
                            aria-label="Previous shop"
                            onClick={() => setPage(page - 1)}
                        >
                            <img src={`${imageAssets}arrowL.png`} alt="" />
                        </button>
                    )}
                    {page < pages.length - 1 && (
                        <button
                            className="icon next"
                            aria-label="Next shop"
                            onClick={() => setPage(page + 1)}
                        >
                            <img src={`${imageAssets}arrowR.png`} alt="" />
                        </button>
                    )}
                    <span className="shop-score" title={fullScore}>
                        {score}
                    </span>
                </>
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
        </main>
    )
}
