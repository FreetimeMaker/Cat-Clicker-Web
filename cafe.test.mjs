import assert from 'node:assert/strict'
import test from 'node:test'
import {
    cafeRewardGoal,
    restoreCafeServed,
    serveCafeGuest,
} from './app/cafe.ts'

test('only matching seats advance the café and completed visits cannot count twice', () => {
    assert.equal(serveCafeGuest(0, 'quiet'), 0)
    assert.equal(serveCafeGuest(0, 'play'), 1)
    assert.equal(serveCafeGuest(1, 'play'), 1)
    assert.equal(serveCafeGuest(1, 'quiet'), 2)
    assert.equal(serveCafeGuest(2, 'play'), cafeRewardGoal)
    assert.equal(serveCafeGuest(cafeRewardGoal, 'play'), cafeRewardGoal)
})

test('workshop yarn is optional and only pleases playful guests', () => {
    assert.equal(serveCafeGuest(0, 'toy'), 0)
    assert.equal(serveCafeGuest(0, 'toy', true), 1)
    assert.equal(serveCafeGuest(1, 'toy', true), 1)
})

test('legacy or malformed café saves restore safely', () => {
    assert.equal(restoreCafeServed(undefined), 0)
    assert.equal(restoreCafeServed('3'), 0)
    assert.equal(restoreCafeServed(1.5), 0)
    assert.equal(restoreCafeServed(-2), 0)
    assert.equal(restoreCafeServed(2), 2)
    assert.equal(restoreCafeServed(100), cafeRewardGoal)
})
