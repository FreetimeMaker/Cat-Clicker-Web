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
                  },
              }
            : {}),
        taps: safe(old.taps, 49 - ranks.lenses),
    }
}
export function tapCrystal(state: Research): Research {
    return state.taps + 1 >= gemGoal(state)
        ? {
              ...state,
              taps: 0,
              gems: new Decimal(state.gems).plus(1).toString(),
          }
        : { ...state, taps: state.taps + 1 }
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

export function mineOre(state: Research): Research {
    if (!mineUnlocked(state)) return state
    return {
        ...state,
        ore: new Decimal(state.ore).plus(orePerHit(state)).toString(),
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
export const automationRules = {
    miner: { name: 'Clockwork Miner', fertilizer: 1 },
    gardener: { name: 'Clockwork Gardener', fertilizer: 2 },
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
