import { achievements } from '../public/playgama-bridge-config.json'

export type Save = {
    cats: number
    prestige?: number
    prestigeNodes?: PrestigeNode[]
    total: number
    cat: number
    click: number
    rate: number
    autoclickRemainder: number
    prices: number[]
    rewards?: Partial<Record<AchievementId, boolean>>
}

export const achievementRewards = {
    first_autoclicker: 25,
    first_cats: 10,
    thousand_cats: 100,
    cat_fortune: 1_000,
    cat_millionaire: 100_000,
    growing_collection: 500,
    full_collection: 1_000_000_000,
} as const
type AchievementId = keyof typeof achievementRewards
export const initial: Save = {
    cats: 0,
    total: 0,
    cat: 0,
    click: 1,
    rate: 0,
    autoclickRemainder: 0,
    prices: [25, 100, 400, 400, 800, 1600],
}
export const storageKey = 'cat-clicker'
export const imageAssets = './assets/images/'
export const soundAssets = './assets/sounds/'
const maxUnlockPrice = Number.MAX_SAFE_INTEGER
export const catUpgradeItem = 2
export const shops = [
    ['Autoclicker 1', 'Buy Autoclicker 1', 75],
    ['Autoclicker 2', 'Buy Autoclicker 2', 300],
    ['Next Button', 'Buy Next Button', maxUnlockPrice],
    ['Autoclicker 3', 'Buy Autoclicker 3', 1200],
    ['Upgrade Cats per Click', 'Buy Upgrade', 21600],
    ['Upgrade Cats per Second', 'Buy Upgrade', 43200],
] as const

export const extensions = [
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

export function achievementProgress(game: Save) {
    const stats = {
        autoclicker: Number(
            game.rewards?.first_autoclicker ||
                game.prices[0] > initial.prices[0]
        ),
        total: game.total,
        collection: (game.prestige ?? 0) > 0 ? extensions.length : game.cat + 1,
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

export const sizes = [
    [187.5, 208.5],
    [180, 120],
    [250, 166.5],
    [100, 150],
    [250, 150],
    [125, 166.75],
    [213, 142.25],
]

export const wholeCats = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
})
const compactCats = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })

export function formatCats(value: number) {
    const suffix = ['', 'K', 'M', 'B', 'T']
    let i = 0
    while (value >= 1000 && i < suffix.length - 1) {
        value /= 1000
        i++
    }
    if (i === 0) return wholeCats.format(Math.floor(value))
    return compactCats.format(Math.floor(value * 10) / 10) + suffix[i]
}

export const maxCats = Number.MAX_SAFE_INTEGER
export const millisecondsPerSecond = 1000

export function addCats(balance: number, amount: number) {
    return balance + Math.min(maxCats - balance, amount)
}

export function earn(game: Save, amount: number): Save {
    if (!Number.isSafeInteger(amount) || amount <= 0) return game
    return {
        ...game,
        cats: addCats(game.cats, amount),
        total: addCats(game.total, amount),
    }
}

type PrestigeNodeSpec = {
    name: string
    description: string
    cost: number
    parent: string | null
    click: number
    rate: number
    start: number
}

export const prestigeTree = {
    foundation: {
        name: 'Foundation',
        description: '+1 Cats per click',
        cost: 1,
        parent: null,
        click: 1,
        rate: 0,
        start: 0,
    },
    paws: {
        name: 'Quick Paws',
        description: '+2 Cats per click',
        cost: 1,
        parent: 'foundation',
        click: 2,
        rate: 0,
        start: 0,
    },
    claws: {
        name: 'Mighty Paws',
        description: '+6 Cats per click',
        cost: 2,
        parent: 'paws',
        click: 6,
        rate: 0,
        start: 0,
    },
    lives: {
        name: 'Nine Lives',
        description: '+25 Cats per click',
        cost: 3,
        parent: 'claws',
        click: 25,
        rate: 0,
        start: 0,
    },
    purr: {
        name: 'Purr Engine',
        description: '+2 Cats per second',
        cost: 1,
        parent: 'foundation',
        click: 0,
        rate: 2,
        start: 0,
    },
    colony: {
        name: 'Purr Colony',
        description: '+8 Cats per second',
        cost: 2,
        parent: 'purr',
        click: 0,
        rate: 8,
        start: 0,
    },
    stash: {
        name: 'Catnip Stash',
        description: 'Start each new round with 500 Cats',
        cost: 1,
        parent: 'foundation',
        click: 0,
        rate: 0,
        start: 500,
    },
    vault: {
        name: 'Catnip Vault',
        description: 'Start each new round with 5,000 more Cats',
        cost: 2,
        parent: 'stash',
        click: 0,
        rate: 0,
        start: 5_000,
    },
} as const satisfies Record<string, PrestigeNodeSpec>
export type PrestigeNode = keyof typeof prestigeTree
export const prestigeNodeIds = Object.keys(prestigeTree) as PrestigeNode[]

export function restorePrestigeNodes(
    value: unknown,
    points: number
): PrestigeNode[] {
    const nodes: PrestigeNode[] = []
    if (!Array.isArray(value)) return nodes
    for (const id of prestigeNodeIds) {
        const node = prestigeTree[id]
        if (
            !value.includes(id) ||
            node.cost > points ||
            (node.parent && !nodes.includes(node.parent))
        )
            continue
        nodes.push(id)
        points -= node.cost
    }
    return nodes
}

export function prestigePoints(game: Save) {
    return (
        (game.prestige ?? 0) -
        (game.prestigeNodes ?? []).reduce(
            (sum, id) => sum + prestigeTree[id].cost,
            0
        )
    )
}

export function unlockPrestigeNode(game: Save, id: PrestigeNode): Save {
    const nodes = game.prestigeNodes ?? []
    const node = prestigeTree[id]
    if (
        nodes.includes(id) ||
        prestigePoints(game) < node.cost ||
        (node.parent && !nodes.includes(node.parent))
    )
        return game
    return { ...game, prestigeNodes: [...nodes, id] }
}

export function resetPrestigeTree(game: Save): Save {
    return { ...game, prestigeNodes: [] }
}

export function startingCats(nodes: readonly PrestigeNode[] = []) {
    return nodes.reduce((sum, id) => sum + prestigeTree[id].start, 0)
}

export const maxLevel = 100
const levelThresholds = [0]
for (let level = 1; level < maxLevel; level++)
    levelThresholds.push(Math.ceil(50 * 1.6 ** (level - 1)))

// Levels come from lifetime Cats, so they survive prestige and need no save data.
export function levelProgress(total: number) {
    let index = 0
    while (index + 1 < maxLevel && total >= levelThresholds[index + 1]) index++
    const current = levelThresholds[index]
    const next = levelThresholds[index + 1]
    return {
        level: index + 1,
        current: total - current,
        needed: next === undefined ? 0 : next - current,
        remaining: next === undefined ? 0 : next - total,
    }
}

/** Each level above 1 adds +1 Cats per click. */
export function levelClickBonus(game: Save) {
    return levelProgress(game.total).level - 1
}

export function effectiveClick(game: Save) {
    return addCats(
        addCats(game.click, levelClickBonus(game)),
        (game.prestigeNodes ?? []).reduce(
            (sum, id) => sum + prestigeTree[id].click,
            0
        )
    )
}

export function effectiveRate(game: Save) {
    return (
        game.rate +
        (game.prestigeNodes ?? []).reduce(
            (sum, id) => sum + prestigeTree[id].rate,
            0
        )
    )
}

export function accrue(game: Save, elapsedMs: number): Save {
    const rate = effectiveRate(game)
    if (!rate || elapsedMs <= 0) return game
    // Keep fractional passive income separate from spendable whole Cats.
    const income =
        game.autoclickRemainder +
        rate * Math.min(elapsedMs, millisecondsPerSecond)
    return {
        ...earn(game, Math.floor(income / millisecondsPerSecond)),
        autoclickRemainder: income % millisecondsPerSecond,
    }
}

export function isMaxed(game: Save, item: number) {
    return item === catUpgradeItem
        ? game.cat >= extensions.length - 1
        : game.prices[item] > shops[item][2]
}

const catPrices = [initial.prices[catUpgradeItem]]
for (let cat = 1; cat < extensions.length; cat++) {
    const multiplier = cat < 5 ? 2 : cat < 10 ? 2.1 : cat < 15 ? 2.2 : 2.3
    catPrices.push(Math.ceil(catPrices[cat - 1] * multiplier))
}

function shopScale(cat: number) {
    return Math.round(1.65 ** Math.max(0, cat - 3))
}

export function shopPrice(game: Save, item: number) {
    const base = game.prices[item]
    return item === catUpgradeItem
        ? Math.min(base, catPrices[game.cat])
        : Math.min(maxCats, base * shopScale(game.cat))
}

export function purchase(game: Save, item: number): Save {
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
            next.rate += shopScale(game.cat)
            next.prices[item] += 25
            break
        case 1:
            next.rate += 2 * shopScale(game.cat)
            next.prices[item] += 100
            break
        case 2:
            next.cat++
            next.click *= 2
            next.rate *= 2
            next.prices[item] = catPrices[next.cat]
            break
        case 3:
            next.rate += 4 * shopScale(game.cat)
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

export function restartWithPrestige(game: Save): Save {
    if (game.cat !== extensions.length - 1 || (game.prestige ?? 0) >= 10)
        return game
    const prestige = Math.min(10, (game.prestige ?? 0) + 1)
    const nodes = game.prestigeNodes ?? []
    return {
        ...initial,
        cats: startingCats(nodes),
        prestige,
        prestigeNodes: game.prestigeNodes,
        click: 1 + prestige,
        total: game.total,
        rewards: game.rewards,
    }
}
