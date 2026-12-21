import Decimal from 'decimal.js'
import { cafeRewardGoal } from './cafe'
import {
    acts,
    emptySideProgress,
    fish,
    postcards,
    type SideProgress,
} from './side-worlds'
import { achievements } from '../public/playgama-bridge-config.json'

import {
    automationClicks,
    automationUnlocked,
    gemMultiplier,
    toyIncomeMultiplier,
    resourceIncomeMultiplier,
    type Research,
} from './research'

export type Save = {
    research?: Research
    cats: string
    incomeRank?: number
    prestige?: number
    prestigeNodes?: PrestigeNode[]
    total: string
    cat: number
    click: number
    rate: number
    autoclickRemainder: number
    prices: number[]
    rewards?: Partial<Record<AchievementId, boolean>>
    generators?: number[]
    lastSeen?: number
    roomDecor?: RoomDecor
    cafeServed?: number
    sideProgress?: SideProgress
    purr?: { charge: number; until: number }
}

export const achievementRewards = {
    first_autoclicker: 25,
    first_cats: 10,
    thousand_cats: 100,
    cat_fortune: 1_000,
    cat_millionaire: 100_000,
    growing_collection: 500,
    full_collection: 1_000_000_000,
    first_gem: 100,
    gem_collector: 1_000,
    crystal_researcher: 750,
    catnip_scientist: 2_000,
    first_pickaxe: 1_000,
    mine_foreman: 7_500,
    first_fertilizer: 2_500,
    clockwork_gardener: 5_000,
    first_prestige: 10_000,
    deep_digger: 15_000,
    toy_maker: 5_000,
} as const
type AchievementId = keyof typeof achievementRewards
export const initial: Save = {
    cats: '0',
    total: '0',
    cat: 0,
    click: 1,
    rate: 0,
    autoclickRemainder: 0,
    prices: [25, 100, 400, 400, 800, 1600],
}
export const roomDecorations = {
    mat: {
        name: 'Cozy mat',
        icon: '🧶',
        goal: 0,
        reaction: 'All paws tucked in.',
    },
    box: {
        name: 'Cardboard box',
        icon: '📦',
        goal: 1_000,
        reaction: 'If I fit, I sit.',
    },
    tower: {
        name: 'Scratching post',
        icon: '🐾',
        goal: 25_000,
        reaction: 'Time for a good stretch!',
    },
    window: {
        name: 'Window perch',
        icon: '🪟',
        goal: 250_000,
        reaction: 'Birdwatching in progress.',
    },
    cushion: {
        name: 'Café cushion',
        icon: '☕',
        goal: 0,
        reaction: 'A quiet nap after a busy café shift.',
    },
    lantern: {
        name: 'Rooftop lantern',
        icon: '🏮',
        goal: 0,
        reaction: 'A little light for late-night adventures.',
    },
    aquarium: {
        name: 'Aquarium',
        icon: '🐠',
        goal: 0,
        reaction: 'Fishwatching is serious business.',
    },
    bow: {
        name: 'Stage bow',
        icon: '🎀',
        goal: 0,
        reaction: 'Dressed for an encore.',
    },
} as const
export const roomRewardHints = {
    cushion: 'Welcome all Purr & Pour guests',
    lantern: 'Find all Rooftop Trails postcards',
    aquarium: 'Catch all Whisker Pier fish',
    bow: 'Finish all Pawprint Theatre acts',
} satisfies Partial<Record<RoomDecor, string>>
export type RoomDecor = keyof typeof roomDecorations
export const roomDecorIds = Object.keys(roomDecorations) as RoomDecor[]

export function roomDecorUnlocked(
    id: RoomDecor,
    total: string,
    cafeServed = 0,
    side = emptySideProgress
) {
    if (id === 'cushion') return cafeServed >= cafeRewardGoal
    if (id === 'lantern') return side.postcards.length >= postcards.length
    if (id === 'aquarium') return side.fish >= fish.length
    if (id === 'bow') return side.acts >= acts.length
    return catsValue(total).gte(roomDecorations[id].goal)
}

export function restoreRoomDecor(
    value: unknown,
    total: string,
    cafeServed = 0,
    side = emptySideProgress
): RoomDecor {
    return (
        roomDecorIds.find(
            (id) =>
                id === value && roomDecorUnlocked(id, total, cafeServed, side)
        ) ?? 'mat'
    )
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
    first_gem: ['gems', 1],
    gem_collector: ['gems', 16],
    crystal_researcher: ['lenses', 2],
    catnip_scientist: ['catnip', 5],
    first_pickaxe: ['pickaxe', 1],
    mine_foreman: ['pickaxe', 5],
    first_fertilizer: ['fertilizer', 1],
    clockwork_gardener: ['fertilizer', 2],
    first_prestige: ['prestige', 1],
    deep_digger: ['depth', 25],
    toy_maker: ['toys', 1],
} as const

export function achievementProgress(game: Save) {
    const stats = {
        autoclicker: Number(
            game.rewards?.first_autoclicker ||
                game.prices[0] > initial.prices[0]
        ),
        total: boundedCats(game.total),
        gems: boundedCats(game.research?.gems ?? '0'),
        lenses: game.research?.ranks.lenses ?? 0,
        catnip: game.research?.ranks.catnip ?? 0,
        pickaxe: game.research?.pickaxe ?? 0,
        fertilizer: game.research?.fertilizer ?? 0,
        prestige: game.prestige ?? 0,
        depth: game.research?.depth ?? 0,
        toys: Object.values(game.research?.toys ?? {}).reduce(
            (sum, count) => sum + count,
            0
        ),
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

export function catsValue(value: Decimal.Value) {
    return new Decimal(value)
}

export function restoreCats(value: unknown): Decimal | undefined {
    if (
        typeof value !== 'number' &&
        (typeof value !== 'string' ||
            value.length > 128 ||
            !/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(value))
    )
        return undefined
    const amount = catsValue(value)
    return amount.isFinite() && amount.gte(0) ? amount : undefined
}

export function boundedCats(value: Decimal.Value) {
    return Decimal.min(value, Number.MAX_SAFE_INTEGER).toNumber()
}

export function formatCats(value: Decimal.Value) {
    const amount = catsValue(value)
    const group = Math.max(0, Math.floor(amount.e / 3))
    const suffix = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'][group]
    if (suffix === undefined) return amount.toExponential(2)
    if (group === 0) return wholeCats.format(amount.floor().toNumber())
    return (
        compactCats.format(
            amount
                .div(Decimal.pow(1000, group))
                .toDecimalPlaces(1, Decimal.ROUND_DOWN)
                .toNumber()
        ) + suffix
    )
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
        cats: catsValue(game.cats).plus(amount).toString(),
        total: catsValue(game.total).plus(amount).toString(),
    }
}

/** The Clockwork Paw helper: a few cat clicks per automation tick. */
export function runCatAutomation(game: Save): Save {
    const research = game.research
    if (
        !research?.automation?.clicker ||
        !automationUnlocked(research, 'clicker')
    )
        return game
    return earn(game, effectiveClick(game) * automationClicks)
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
    rhythm: {
        name: 'Paw Rhythm',
        description:
            'Purr Power charges in 15 clicks instead of 25 and lasts 12 seconds instead of 8',
        cost: 2,
        parent: 'paws',
        click: 0,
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
    bargains: {
        name: 'Tiny Paws Union',
        description:
            'The first 10 units of each generator cost 25% less (rounded up)',
        cost: 2,
        parent: 'purr',
        click: 0,
        rate: 0,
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
export const maxPrestige = prestigeNodeIds.reduce(
    (sum, id) => sum + prestigeTree[id].cost,
    0
)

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

const levelThresholds = [0]
// Stop adding levels once the next threshold could no longer be reached.
for (let level = 1; ; level++) {
    const threshold = Math.ceil(50 * 1.6 ** (level - 1))
    if (threshold > maxCats) break
    levelThresholds.push(threshold)
}
export const maxLevel = levelThresholds.length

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

export const levelPercentPerLevel = 2
export const levelMilestoneEvery = 10
export const levelMilestoneMultiplier = 1.5

/**
 * Idle-clicker style level bonus: every level adds +2% Cats, and every
 * 10th level is a milestone that multiplies all Cats by 1.5.
 */
export function levelBonus(level: number) {
    const percent = (level - 1) * levelPercentPerLevel
    const milestones = Math.floor((level - 1) / levelMilestoneEvery)
    const multiplier =
        (1 + percent / 100) * levelMilestoneMultiplier ** milestones
    const nextMilestone = (milestones + 1) * levelMilestoneEvery + 1
    return { percent, milestones, multiplier, nextMilestone }
}

function applyMultiplier(value: number, multiplier: number, limit: number) {
    return Math.min(limit, Math.floor(value * multiplier))
}

export const generators = [
    { name: 'Yarn Ball', cost: 150, rate: 1 },
    { name: 'Scratching Post', cost: 1_800, rate: 9 },
    { name: 'Kitten Nursery', cost: 21_000, rate: 75 },
    { name: 'Cat Café', cost: 250_000, rate: 600 },
    { name: 'Catnip Farm', cost: 3_000_000, rate: 5_000 },
    { name: 'Cat Shelter', cost: 36_000_000, rate: 40_000 },
    { name: 'Whisker Factory', cost: 430_000_000, rate: 330_000 },
    { name: 'Moon Cattery', cost: 5_200_000_000, rate: 2_700_000 },
] as const
export const generatorCostGrowth = 1.15
export const generatorMilestones = [10, 25, 50, 100, 150, 200, 300, 400, 500]

export function generatorCounts(game: Save) {
    return generators.map((_, index) => game.generators?.[index] ?? 0)
}

export function restoreGenerators(value: unknown) {
    return generators.map((_, index) => {
        const count = Array.isArray(value) ? value[index] : 0
        return Number.isSafeInteger(count) && count > 0 ? count : 0
    })
}

export function generatorUnitPrice(index: number, owned: number) {
    return Math.min(
        maxCats,
        Math.ceil(generators[index].cost * generatorCostGrowth ** owned)
    )
}

function generatorPrice(game: Save, index: number, owned: number) {
    const price = generatorUnitPrice(index, owned)
    return owned < 10 && game.prestigeNodes?.includes('bargains')
        ? Math.ceil((price * 3) / 4)
        : price
}

/** Price of the next `amount` units, or how many are affordable when amount is 'max'. */
export const buyAmounts = [1, 10, 'max'] as const
export type BuyAmount = (typeof buyAmounts)[number]

export function generatorBulk(
    game: Save,
    index: number,
    amount: number | 'max'
) {
    let owned = generatorCounts(game)[index]
    let count = 0
    let price = 0
    const limit = amount === 'max' ? 1_000 : amount
    while (count < limit) {
        const next = generatorPrice(game, index, owned)
        if (amount === 'max' && catsValue(game.cats).lt(price + next)) break
        price += next
        owned++
        count++
    }
    if (amount === 'max' && count === 0)
        price = generatorPrice(game, index, owned)
    return { count: Math.max(count, amount === 'max' ? 1 : count), price }
}

export function generatorMultiplier(owned: number) {
    return 2 ** generatorMilestones.filter((m) => owned >= m).length
}

export function nextGeneratorMilestone(owned: number) {
    return generatorMilestones.find((m) => owned < m)
}

export function generatorRates(game: Save) {
    return generatorCounts(game).map(
        (owned, index) =>
            owned * generators[index].rate * generatorMultiplier(owned)
    )
}

export function generatorRevealed(game: Save, index: number) {
    const counts = generatorCounts(game)
    return (
        index === 0 ||
        counts[index] > 0 ||
        counts[index - 1] > 0 ||
        catsValue(game.total).gte(generators[index].cost / 2)
    )
}

export function buyGenerator(
    game: Save,
    index: number,
    amount: number | 'max'
): Save {
    if (!generators[index] || !generatorRevealed(game, index)) return game
    const { count, price } = generatorBulk(game, index, amount)
    if (!Number.isSafeInteger(price) || catsValue(game.cats).lt(price))
        return game
    const counts = generatorCounts(game)
    counts[index] += count
    return {
        ...game,
        cats: catsValue(game.cats).minus(price).toString(),
        generators: counts,
    }
}

export const offlineEfficiency = 0.5
export const offlineCapMs = 8 * 60 * 60 * 1000

/** Idle income for time spent away, at reduced efficiency and capped at 8 hours. */
export function offlineEarnings(game: Save, now: number) {
    if (!Number.isSafeInteger(game.lastSeen) || game.lastSeen! >= now) return 0
    const elapsed = Math.min(now - game.lastSeen!, offlineCapMs)
    return Math.floor(
        (effectiveRate(game) * elapsed * offlineEfficiency) /
            millisecondsPerSecond
    )
}

function prestigeSum(game: Save, stat: 'click' | 'rate') {
    return (game.prestigeNodes ?? []).reduce(
        (sum, id) => sum + prestigeTree[id][stat],
        0
    )
}

export const maxIncomeRank = 15
export function incomeUpgradeCost(game: Save) {
    return catsValue(500).times(catsValue(2).pow(game.incomeRank ?? 0))
}
export function buyIncomeUpgrade(game: Save): Save {
    const rank = game.incomeRank ?? 0
    const cost = incomeUpgradeCost(game)
    if (
        rank >= maxIncomeRank ||
        catsValue(game.total).lt(100) ||
        catsValue(game.cats).lt(cost)
    )
        return game
    return {
        ...game,
        incomeRank: rank + 1,
        cats: catsValue(game.cats).minus(cost).toString(),
    }
}

export function incomeMultiplier(game: Save) {
    return (
        levelBonus(levelProgress(boundedCats(game.total)).level).multiplier *
        (1 + (game.research?.ranks.catnip ?? 0) / 10) *
        (1 + (game.incomeRank ?? 0) * 0.1) *
        toyIncomeMultiplier(game.research) *
        Decimal.min(
            maxCats,
            resourceIncomeMultiplier(game.research)
        ).toNumber() *
        Decimal.min(maxCats, gemMultiplier(game.research?.gems)).toNumber()
    )
}

export function effectiveClick(game: Save) {
    return applyMultiplier(
        addCats(game.click, prestigeSum(game, 'click')),
        incomeMultiplier(game),
        maxCats
    )
}

export function purrSettings(game: Save) {
    return game.prestigeNodes?.includes('rhythm')
        ? { target: 15, duration: 12_000 }
        : { target: 25, duration: 8_000 }
}

export function manualClick(
    game: Save,
    now: number,
    visitorBoost: boolean
): Save {
    const { target, duration } = purrSettings(game)
    const active = (game.purr?.until ?? 0) > now
    const click = effectiveClick(game)
    // Both timed effects double manual clicks, but overlapping them does not quadruple income.
    const earned = earn(
        game,
        active || visitorBoost ? addCats(click, click) : click
    )
    if (active) return earned
    const charge = (game.purr?.charge ?? 0) + 1
    return {
        ...earned,
        purr:
            charge >= target
                ? { charge: 0, until: now + duration }
                : { charge, until: 0 },
    }
}

export function effectiveRate(game: Save) {
    return applyMultiplier(
        addCats(
            game.rate + prestigeSum(game, 'rate'),
            generatorRates(game).reduce((sum, rate) => sum + rate, 0)
        ),
        incomeMultiplier(game),
        Math.floor(maxCats / (millisecondsPerSecond + 1))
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

export const clickUpgradeItem = 4

export function shopPrice(game: Save, item: number) {
    const base = game.prices[item]
    if (
        item === clickUpgradeItem &&
        base === initial.prices[item] &&
        game.cat === 0
    )
        return 10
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
        catsValue(game.cats).lt(price)
    )
        return game

    const next = {
        ...game,
        cats: catsValue(game.cats).minus(price).toString(),
        prices: [...game.prices],
    }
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
    if (
        game.cat !== extensions.length - 1 ||
        (game.prestige ?? 0) >= maxPrestige
    )
        return game
    const prestige = (game.prestige ?? 0) + 1
    const nodes = game.prestigeNodes ?? []
    return {
        ...initial,
        cats: String(startingCats(nodes)),
        prestige,
        prestigeNodes: game.prestigeNodes,
        research: game.research,
        roomDecor: game.roomDecor,
        cafeServed: game.cafeServed,
        sideProgress: game.sideProgress,
        click: 1 + prestige,
        total: game.total,
        rewards: game.rewards,
    }
}
