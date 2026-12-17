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
    for (let i = 0; i < 5; i++) state = mineOre(state)
    state = buyPickaxe(state)
    assert.equal(state.ore, '0')
    assert.equal(mineOre(state).ore, '2')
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
