import assert from 'node:assert/strict'
import test from 'node:test'
import {
    acts,
    biteZoneStart,
    castDuration,
    checkCue,
    emptySideProgress,
    fish,
    reelIn,
    restoreSideProgress,
} from './app/side-worlds.ts'

test('side-world progress safely restores legacy and malformed saves', () => {
    assert.deepEqual(restoreSideProgress(undefined), emptySideProgress)
    assert.deepEqual(
        restoreSideProgress({
            postcards: [2, 2, -1, '0', 0],
            fish: 99,
            acts: 1.5,
        }),
        { postcards: [0, 2], fish: fish.length, acts: 0 }
    )
})

test('only reels within the bite zone catch a fish', () => {
    for (let i = 0; i < fish.length; i++) {
        const end = castDuration(i)
        const start = (end * biteZoneStart) / 100
        assert.equal(reelIn(i, start - 1), false)
        assert.equal(reelIn(i, start), true)
        assert.equal(reelIn(i, end), true)
        assert.equal(reelIn(i, end + 1), false)
    }
    assert.equal(reelIn(fish.length, 1000), false)
})

test('theatre acts only complete on the final correct cue', () => {
    for (const [act, sequence] of acts.entries()) {
        for (const [step, cue] of sequence.entries()) {
            assert.equal(
                checkCue(act, step, cue),
                step === sequence.length - 1 ? 'complete' : 'continue'
            )
        }
    }
    assert.equal(checkCue(0, 0, 'Bell'), 'miss')
    assert.equal(checkCue(acts.length, 0, 'Paw'), 'miss')
})
