export const postcards = [
    'Chimney skyline',
    'Moonlit greenhouse',
    'Bell tower',
] as const
export const fish = ['Silver minnow', 'Striped perch', 'Moon koi'] as const
export const cues = ['Paw', 'Bell', 'Purr'] as const
export type Cue = (typeof cues)[number]
export const acts: readonly (readonly Cue[])[] = [
    ['Paw', 'Bell', 'Purr'],
    ['Bell', 'Paw', 'Bell', 'Purr'],
    ['Purr', 'Paw', 'Bell', 'Paw', 'Purr'],
]

export type SideProgress = { postcards: number[]; fish: number; acts: number }
export const emptySideProgress: SideProgress = {
    postcards: [],
    fish: 0,
    acts: 0,
}

export function restoreSideProgress(value: unknown): SideProgress {
    const old = value as Partial<SideProgress> | undefined
    const count = (n: unknown, max: number) =>
        typeof n === 'number' && Number.isInteger(n)
            ? Math.max(0, Math.min(n, max))
            : 0
    return {
        postcards: postcards.flatMap((_, i) =>
            Array.isArray(old?.postcards) && old.postcards.includes(i)
                ? [i]
                : []
        ),
        fish: count(old?.fish, fish.length),
        acts: count(old?.acts, acts.length),
    }
}

export const biteZoneStart = 70
export function reelIn(index: number, elapsed: number) {
    return (
        index >= 0 &&
        index < fish.length &&
        elapsed >= (biteZoneStart / 100) * castDuration(index) &&
        elapsed <= castDuration(index)
    )
}

export function castDuration(index: number) {
    return 2400 - index * 400
}

export function checkCue(act: number, step: number, cue: Cue) {
    const sequence = acts[act]
    if (!sequence || sequence[step] !== cue) return 'miss'
    return step === sequence.length - 1 ? 'complete' : 'continue'
}
