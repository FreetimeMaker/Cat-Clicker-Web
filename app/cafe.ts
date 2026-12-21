export const cafeGuests = [
    {
        name: 'Mochi',
        hint: 'Mochi has the zoomies and keeps batting at the menu.',
        seat: 'play',
    },
    {
        name: 'Miso',
        hint: 'Miso yawns and looks for somewhere quiet to curl up.',
        seat: 'quiet',
    },
    {
        name: 'Pepper',
        hint: 'Pepper is eyeing the toys and crouching for a pounce.',
        seat: 'play',
    },
] as const

export type CafeSeat = (typeof cafeGuests)[number]['seat']
export const cafeRewardGoal = cafeGuests.length

export function restoreCafeServed(value: unknown) {
    return typeof value === 'number' && Number.isInteger(value)
        ? Math.max(0, Math.min(cafeRewardGoal, value))
        : 0
}

export function serveCafeGuest(
    served: number,
    seat: CafeSeat | 'toy',
    hasToy = false
) {
    const guest = cafeGuests[served]
    return guest &&
        (guest.seat === seat ||
            (seat === 'toy' && hasToy && guest.seat === 'play'))
        ? served + 1
        : served
}
