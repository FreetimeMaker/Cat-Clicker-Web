import assert from 'node:assert/strict'
import { gemMultiplier } from './app/research.ts'

test('gem boost grows with diminishing returns', () => {
    assert.equal(gemMultiplier('0').toString(), '1')
    assert.equal(gemMultiplier('1').toString(), '1.25')
    assert.equal(gemMultiplier('4').toString(), '1.5')
    assert.equal(gemMultiplier('16').toString(), '2')
    assert.ok(gemMultiplier('1e+1000').isFinite())
})
import { runAutomation, setAutomation } from './app/research.ts'
import {
    buyFertilizer,
    farmGrowthMs,
    orePerHit,
    tendFarm,
} from './app/research.ts'
import { buyPickaxe, mineOre, mineUnlocked } from './app/research.ts'
import test from 'node:test'
import {
    buyResearch,
    gemGoal,
    initialResearch,
    labUnlocked,
    restoreResearch,
    runExperiment,
    tapCrystal,
} from './app/research.ts'

test('lab unlocks after three crystals; research affects crystal progress', () => {
    assert.equal(runExperiment(initialResearch), initialResearch)
    let state = initialResearch
    for (let i = 0; i < 149; i++) state = tapCrystal(state)
    assert.equal(labUnlocked(state), false)
    state = tapCrystal(state)
    assert.equal(state.gems, '3')
    for (let i = 0; i < 5; i++) state = runExperiment(state)
    state = buyResearch(state, 'lenses')
    assert.equal(state.points, '0')
    assert.equal(gemGoal(state), 49)
    assert.equal(buyResearch(state, 'lenses'), state)
    assert.deepEqual(restoreResearch(state), state)
})

test('legacy data defaults safely and corrupt inputs are clamped', () => {
    assert.equal(restoreResearch(undefined), initialResearch)
    const state = restoreResearch({
        version: 1,
        points: '-100',
        gems: '1e+50',
        ranks: { lenses: 999 },
        taps: 999,
    })
    assert.equal(state.points, '0')
    assert.equal(state.gems, '1e+50')
    assert.equal(state.ranks.lenses, 20)
    assert.equal(state.taps, 29)
})

test('the mine requires research, and ore upgrades improve experiments', () => {
    assert.equal(mineOre(initialResearch), initialResearch)
    let state = restoreResearch({
        version: 1,
        gems: '3',
        points: '0',
        ranks: { lenses: 2 },
    })
    assert.ok(mineUnlocked(state))
    state = buyPickaxe({ ...state, ore: '5' })
    assert.equal(state.ore, '0')
    assert.equal(mineOre(state).ore, '0')
    assert.equal(mineOre({ ...state, blockDamage: 4 }).ore, '2')
    assert.equal(runExperiment(state).points, '2')
    assert.deepEqual(restoreResearch(state), state)
})

test('farm growth survives reload and yields once per planting', () => {
    const now = 1_000_000
    assert.equal(tendFarm(initialResearch, now), initialResearch)
    const unlocked = restoreResearch({
        version: 1,
        gems: '3',
        pickaxe: 2,
        ranks: { lenses: 2 },
    })
    const planted = restoreResearch(tendFarm(unlocked, now))
    assert.equal(tendFarm(planted, now + farmGrowthMs - 1), planted)
    const harvested = tendFarm(planted, now + farmGrowthMs)
    assert.equal(harvested.crops, '3')
    assert.equal(tendFarm(harvested, now + farmGrowthMs).crops, '3')
    const upgraded = buyFertilizer(harvested)
    assert.equal(upgraded.crops, '0')
    assert.equal(orePerHit(upgraded), orePerHit(unlocked) + 1)
})

test('automation is gated, persisted and respects independent toggles', () => {
    assert.equal(setAutomation(initialResearch, 'miner', true), initialResearch)
    const now = 1_000_000
    const farm = restoreResearch({
        version: 1,
        gems: '3',
        pickaxe: 2,
        fertilizer: 2,
        ranks: { lenses: 2 },
    })
    let state = restoreResearch(setAutomation(farm, 'gardener', true))
    state = runAutomation(state, now)
    assert.equal(state.cropReadyAt, now + farmGrowthMs)
    assert.equal(state.ore, '0')
    state = setAutomation(state, 'miner', true)
    state = runAutomation(state, now + farmGrowthMs)
    assert.equal(state.ore, '5')
    assert.equal(state.crops, '3')
    const stopped = setAutomation(
        setAutomation(state, 'miner', false),
        'gardener',
        false
    )
    assert.equal(runAutomation(stopped, now + 60_000), stopped)
})

import {
    blockHp,
    canCraftToy,
    craftToy,
    gemVeinEvery,
    mineLayer,
    orePerMine,
    tapsPerTap,
    toyCost,
    workshopUnlocked,
} from './app/research.ts'

test('mining breaks blocks, digs deeper and finds gem veins', () => {
    let state = restoreResearch({
        version: 1,
        gems: '3',
        ranks: { lenses: 2 },
    })
    assert.equal(state.depth, 0)
    for (let i = 0; i < blockHp(0) - 1; i++) state = mineOre(state)
    assert.equal(state.depth, 0)
    assert.equal(state.ore, '0')
    state = mineOre(state)
    assert.equal(state.depth, 1)
    assert.equal(state.ore, '1')
    assert.equal(state.blockDamage, 0)
    const deep = restoreResearch({
        ...state,
        depth: gemVeinEvery - 1,
        blockDamage: blockHp(gemVeinEvery - 1) - 1,
    })
    const vein = mineOre(deep)
    assert.equal(vein.depth, gemVeinEvery)
    assert.equal(vein.gems, '4')
    assert.equal(mineLayer(gemVeinEvery).name, 'Clay')
    assert.equal(mineLayer(0).ore, 'Copper')
    assert.equal(mineLayer(gemVeinEvery).ore, 'Tin')
    const tin = mineOre({ ...vein, blockDamage: blockHp(vein.depth) - 1 })
    assert.equal(tin.ore, '4')
    assert.equal(orePerMine(vein), 2)
    assert.deepEqual(restoreResearch(vein), vein)
})

test('corrupt mine progress is clamped to the current block', () => {
    const state = restoreResearch({
        version: 1,
        depth: -4,
        blockDamage: 999,
        toys: { yarn: 99, laser: 1.5 },
    })
    assert.equal(state.depth, 0)
    assert.equal(state.blockDamage, blockHp(0) - 1)
    assert.deepEqual(state.toys, { yarn: 10, laser: 0, scratcher: 0 })
})

test('the workshop crafts toys with scaling costs and boosts', () => {
    const locked = restoreResearch({
        version: 1,
        gems: '3',
        pickaxe: 2,
        ore: '1000',
        crops: '1000',
        points: '1000',
        ranks: { lenses: 2 },
    })
    assert.equal(workshopUnlocked(locked), false)
    assert.equal(craftToy(locked, 'yarn'), locked)
    const open = { ...locked, fertilizer: 1 }
    assert.ok(canCraftToy(open, 'laser'))
    let state = craftToy(open, 'laser')
    assert.equal(state.toys.laser, 1)
    assert.equal(state.ore, '960')
    assert.equal(state.points, '990')
    assert.equal(tapsPerTap(state), 2)
    assert.deepEqual(
        toyCost(state, 'laser').map(([r, a]) => [r, a.toString()]),
        [
            ['ore', '80'],
            ['points', '20'],
        ]
    )
    assert.equal(tapCrystal({ ...state, taps: 0 }).taps, 2)
    const poor = { ...open, crops: '0' }
    assert.equal(craftToy(poor, 'yarn'), poor)
})

test('the clockwork researcher collects RP once unlocked', () => {
    const now = 1_000_000
    const farm = restoreResearch({
        version: 1,
        gems: '3',
        pickaxe: 2,
        fertilizer: 2,
        ranks: { lenses: 2 },
    })
    assert.equal(setAutomation(farm, 'researcher', true), farm)
    const unlocked = { ...farm, fertilizer: 3 }
    let state = restoreResearch(setAutomation(unlocked, 'researcher', true))
    assert.equal(state.automation.researcher, true)
    state = runAutomation(state, now)
    assert.equal(state.points, '3')
    assert.equal(state.ore, '0')
})

test('the clockwork polisher taps the crystal several times per tick', () => {
    const farm = restoreResearch({
        version: 1,
        gems: '3',
        pickaxe: 2,
        fertilizer: 3,
        ranks: { lenses: 2 },
    })
    assert.equal(setAutomation(farm, 'polisher', true), farm)
    assert.equal(setAutomation(farm, 'clicker', true), farm)
    const unlocked = { ...farm, fertilizer: 4 }
    let state = restoreResearch(setAutomation(unlocked, 'polisher', true))
    assert.equal(state.automation.polisher, true)
    state = runAutomation(state, 1_000_000)
    assert.equal(state.taps, 5)
    const paw = setAutomation({ ...state, fertilizer: 5 }, 'clicker', true)
    assert.equal(restoreResearch(paw).automation.clicker, true)
    // The paw only earns Cats, so it leaves research progress untouched.
    const pawOnly = { ...paw, automation: { clicker: true } }
    assert.equal(runAutomation(pawOnly, 1), pawOnly)
})
