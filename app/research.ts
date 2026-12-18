import Decimal from 'decimal.js'

export const gemUnlockCats = 1_000
export const labUnlockGems = 3
export const researchUpgrades = {
    lenses: {
        name: 'Crystal Lenses',
        description: 'One fewer tap per Gem',
        base: 5,
        scale: 2,
        cap: 20,
    },
    catnip: {
        name: 'Golden Catnip',
        description: '+10% Cats per click and per second',
        base: 10,
        scale: 2,
        cap: 20,
    },
} as const
export type ResearchUpgrade = keyof typeof researchUpgrades
export type Research = {
    version: 1
    gems: string
    points: string
    ore: string
    pickaxe: number
    crops: string
    fertilizer: number
    cropReadyAt: number
    automation?: Partial<Record<AutomationId, boolean>>
    taps: number
    ranks: Record<ResearchUpgrade, number>
    depth: number
    blockDamage: number
    toys: Record<ToyId, number>
}
export const initialResearch: Research = {
    version: 1,
    gems: '0',
    points: '0',
    ore: '0',
    pickaxe: 0,
    crops: '0',
    fertilizer: 0,
    cropReadyAt: 0,
    taps: 0,
    ranks: { lenses: 0, catnip: 0 },
    depth: 0,
    blockDamage: 0,
    toys: { yarn: 0, laser: 0, scratcher: 0 },
}

export function gemMultiplier(gems: string = '0') {
    return new Decimal(gems).sqrt().times(0.25).plus(1)
}

export function gemGoal(state: Research) {
    return 50 - state.ranks.lenses
}
export function labUnlocked(state: Research) {
    return new Decimal(state.gems).gte(labUnlockGems)
}
export function researchCost(state: Research, id: ResearchUpgrade) {
    const item = researchUpgrades[id]
    return new Decimal(item.base).times(
        new Decimal(item.scale).pow(state.ranks[id])
    )
}
export function restoreResearch(value: unknown): Research {
    if (
        !value ||
        typeof value !== 'object' ||
        (value as Partial<Research>).version !== 1
    )
        return initialResearch
    const old = value as Partial<Research>
    const safe = (v: unknown, max: number) =>
        typeof v === 'number' && Number.isInteger(v)
            ? Math.max(0, Math.min(max, v))
            : 0
    const balance = (v: unknown) =>
        typeof v === 'string' &&
        /^\d+(?:\.\d+)?(?:e[+]\d+)?$/i.test(v) &&
        v.length < 100 &&
        new Decimal(v).isFinite()
            ? v
            : '0'
    const ranks = {
        lenses: safe(old.ranks?.lenses, researchUpgrades.lenses.cap),
        catnip: safe(old.ranks?.catnip, researchUpgrades.catnip.cap),
    }
    const depth = safe(old.depth, maxDepth)
    const toys = {
        yarn: safe(old.toys?.yarn, toyRecipes.yarn.cap),
        laser: safe(old.toys?.laser, toyRecipes.laser.cap),
        scratcher: safe(old.toys?.scratcher, toyRecipes.scratcher.cap),
    }
    return {
        version: 1,
        ranks,
        gems: balance(old.gems),
        points: balance(old.points),
        ore: balance(old.ore),
        pickaxe: safe(old.pickaxe, 15),
        crops: balance(old.crops),
        fertilizer: safe(old.fertilizer, 15),
        cropReadyAt: safe(old.cropReadyAt, Number.MAX_SAFE_INTEGER),
        ...(old.automation
            ? {
                  automation: {
                      miner: old.automation.miner === true,
                      gardener: old.automation.gardener === true,
                      researcher: old.automation.researcher === true,
                      polisher: old.automation.polisher === true,
                      clicker: old.automation.clicker === true,
                  },
              }
            : {}),
        taps: safe(old.taps, 49 - ranks.lenses),
        depth,
        blockDamage: safe(old.blockDamage, blockHp(depth) - 1),
        toys,
    }
}
export function tapCrystal(state: Research): Research {
    const taps = state.taps + tapsPerTap(state)
    return taps >= gemGoal(state)
        ? {
              ...state,
              taps: 0,
              gems: new Decimal(state.gems).plus(1).toString(),
          }
        : { ...state, taps }
}
export function runExperiment(state: Research): Research {
    if (!labUnlocked(state)) return state
    return {
        ...state,
        points: new Decimal(state.points).plus(1 + state.pickaxe).toString(),
    }
}
export function mineUnlocked(state: Research) {
    return labUnlocked(state) && state.ranks.lenses >= 2
}

/** Layers get harder to break the deeper you dig, but yield more Ore. */
export const mineLayers = [
    { name: 'Topsoil', depth: 0, hp: 5, yield: 1 },
    { name: 'Clay', depth: 10, hp: 15, yield: 2 },
    { name: 'Limestone', depth: 25, hp: 40, yield: 4 },
    { name: 'Granite', depth: 50, hp: 100, yield: 8 },
    { name: 'Moonstone', depth: 100, hp: 250, yield: 16 },
] as const
export const maxDepth = 1_000_000
/** Breaking a block at a depth divisible by this also finds a Gem. */
export const gemVeinEvery = 10

export function mineLayer(depth: number) {
    return mineLayers.findLast((layer) => depth >= layer.depth) ?? mineLayers[0]
}
export function nextMineLayer(depth: number) {
    return mineLayers.find((layer) => layer.depth > depth)
}
export function blockHp(depth: number) {
    const layer = mineLayer(depth)
    // Each block inside a layer is a little tougher than the one before.
    return Math.ceil(layer.hp * (1 + (depth - layer.depth) * 0.05))
}
export function mineDamage(state: Research) {
    return orePerHit(state) + state.toys.scratcher
}
export function orePerMine(state: Research) {
    return orePerHit(state) * mineLayer(state.depth).yield
}

export function mineOre(state: Research): Research {
    if (!mineUnlocked(state)) return state
    const ore = new Decimal(state.ore).plus(orePerMine(state)).toString()
    const damage = state.blockDamage + mineDamage(state)
    if (damage < blockHp(state.depth) || state.depth >= maxDepth)
        return { ...state, ore, blockDamage: damage }
    const depth = state.depth + 1
    return {
        ...state,
        ore,
        depth,
        blockDamage: 0,
        gems:
            depth % gemVeinEvery === 0
                ? new Decimal(state.gems).plus(1).toString()
                : state.gems,
    }
}

export const farmGrowthMs = 15_000
export function farmUnlocked(state: Research) {
    return mineUnlocked(state) && state.pickaxe >= 2
}
export function orePerHit(state: Research) {
    return 1 + state.pickaxe + state.fertilizer
}
export function tendFarm(state: Research, now: number): Research {
    if (!farmUnlocked(state) || !Number.isSafeInteger(now) || now <= 0)
        return state
    if (state.cropReadyAt === 0)
        return { ...state, cropReadyAt: now + farmGrowthMs }
    if (state.cropReadyAt > now) return state
    return {
        ...state,
        cropReadyAt: 0,
        crops: new Decimal(state.crops).plus(3).toString(),
    }
}
/** Clicking helpers press this many times per automation tick. */
export const automationClicks = 5
export const automationRules = {
    miner: { name: 'Clockwork Miner', detail: 'mines once', fertilizer: 1 },
    gardener: {
        name: 'Clockwork Gardener',
        detail: 'plants and harvests',
        fertilizer: 2,
    },
    researcher: {
        name: 'Clockwork Researcher',
        detail: 'runs an experiment',
        fertilizer: 3,
    },
    polisher: {
        name: 'Clockwork Polisher',
        detail: `taps the crystal ${automationClicks} times`,
        fertilizer: 4,
    },
    clicker: {
        name: 'Clockwork Paw',
        detail: `clicks the cat ${automationClicks} times`,
        fertilizer: 5,
    },
} as const
export type AutomationId = keyof typeof automationRules
export const automationIntervalMs = 5_000

export function automationUnlocked(state: Research, id: AutomationId) {
    return (
        farmUnlocked(state) &&
        state.fertilizer >= automationRules[id].fertilizer
    )
}

export function setAutomation(
    state: Research,
    id: AutomationId,
    enabled: boolean
): Research {
    if (!automationUnlocked(state, id)) return state
    return { ...state, automation: { ...state.automation, [id]: enabled } }
}

export function runAutomation(state: Research, now: number): Research {
    let next = state
    if (state.automation?.miner && automationUnlocked(state, 'miner'))
        next = mineOre(next)
    if (state.automation?.gardener && automationUnlocked(state, 'gardener'))
        next = tendFarm(next, now)
    if (state.automation?.researcher && automationUnlocked(state, 'researcher'))
        next = runExperiment(next)
    if (state.automation?.polisher && automationUnlocked(state, 'polisher'))
        for (let i = 0; i < automationClicks; i++) next = tapCrystal(next)
    // The Clockwork Paw earns Cats, so it runs in runCatAutomation instead.
    return next
}

export function fertilizerCost(state: Research) {
    return new Decimal(3).times(new Decimal(2).pow(state.fertilizer))
}
export function buyFertilizer(state: Research): Research {
    const cost = fertilizerCost(state)
    if (
        !farmUnlocked(state) ||
        state.fertilizer >= 15 ||
        new Decimal(state.crops).lt(cost)
    )
        return state
    return {
        ...state,
        fertilizer: state.fertilizer + 1,
        crops: new Decimal(state.crops).minus(cost).toString(),
    }
}

export function pickaxeCost(state: Research) {
    return new Decimal(5).times(new Decimal(2).pow(state.pickaxe))
}

export function buyPickaxe(state: Research): Research {
    const cost = pickaxeCost(state)
    if (
        !mineUnlocked(state) ||
        state.pickaxe >= 15 ||
        new Decimal(state.ore).lt(cost)
    )
        return state
    return {
        ...state,
        pickaxe: state.pickaxe + 1,
        ore: new Decimal(state.ore).minus(cost).toString(),
    }
}

export function buyResearch(state: Research, id: ResearchUpgrade): Research {
    const cost = researchCost(state, id)
    if (
        !labUnlocked(state) ||
        state.ranks[id] >= researchUpgrades[id].cap ||
        new Decimal(state.points).lt(cost)
    )
        return state
    const next = {
        ...state,
        ranks: { ...state.ranks, [id]: state.ranks[id] + 1 },
        points: new Decimal(state.points).minus(cost).toString(),
    }
    return { ...next, taps: Math.min(next.taps, gemGoal(next) - 1) }
}

export const toyRecipes = {
    yarn: {
        name: 'Yarn Ball',
        description: '+10% Cats per click and per second',
        cost: { crops: 5, ore: 10 },
        cap: 10,
    },
    laser: {
        name: 'Laser Pointer',
        description: '+1 Gem progress per crystal tap',
        cost: { ore: 40, points: 10 },
        cap: 5,
    },
    scratcher: {
        name: 'Scratching Post',
        description: '+1 block damage per mine hit',
        cost: { crops: 15, points: 5 },
        cap: 10,
    },
} as const
export type ToyId = keyof typeof toyRecipes
type ToyResource = 'ore' | 'crops' | 'points'
export const workshopUnlockFertilizer = 1

export function workshopUnlocked(state: Research) {
    return farmUnlocked(state) && state.fertilizer >= workshopUnlockFertilizer
}
export function toyCost(state: Research, id: ToyId) {
    const scale = new Decimal(2).pow(state.toys[id])
    return Object.entries(toyRecipes[id].cost).map(
        ([resource, amount]) =>
            [resource as ToyResource, scale.times(amount)] as const
    )
}
export function canCraftToy(state: Research, id: ToyId) {
    return (
        workshopUnlocked(state) &&
        state.toys[id] < toyRecipes[id].cap &&
        toyCost(state, id).every(([resource, amount]) =>
            new Decimal(state[resource]).gte(amount)
        )
    )
}
export function craftToy(state: Research, id: ToyId): Research {
    if (!canCraftToy(state, id)) return state
    const next = { ...state, toys: { ...state.toys, [id]: state.toys[id] + 1 } }
    for (const [resource, amount] of toyCost(state, id))
        next[resource] = new Decimal(state[resource]).minus(amount).toString()
    return next
}
export function tapsPerTap(state: Research) {
    return 1 + state.toys.laser
}
export function toyIncomeMultiplier(state: Research | undefined) {
    // Also called with not-yet-restored saves from before the workshop existed.
    return 1 + (state?.toys?.yarn ?? 0) / 10
}
