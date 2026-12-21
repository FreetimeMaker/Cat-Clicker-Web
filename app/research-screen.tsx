import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import Decimal from 'decimal.js'
import { PierWorld, RooftopWorld, TheatreWorld } from './side-world-screens'
import {
    catsValue,
    formatCats,
    imageAssets,
    extensions,
    roomDecorations,
    roomDecorIds,
    roomDecorUnlocked,
    roomRewardHints,
    restoreRoomDecor,
    type Save,
} from './game-model'
import {
    cafeGuests,
    cafeRewardGoal,
    serveCafeGuest,
    type CafeSeat,
} from './cafe'
import {
    buyResearch,
    gemGoal,
    extraUpgrades,
    extraUpgradeIds,
    extraRank,
    extraUpgradeCost,
    canBuyExtra,
    buyExtraUpgrade,
    gemsPerCycle,
    pointsPerExperiment,
    cropsPerHarvest,
    gemMultiplier,
    resourceBoost,
    stockpileMultiplier,
    gemUnlockCats,
    initialResearch,
    labUnlockGems,
    labUnlocked,
    researchCost,
    researchUpgrades,
    runExperiment,
    tapCrystal,
    mineUnlocked,
    mineOre,
    pickaxeCost,
    buyPickaxe,
    farmUnlocked,
    tendFarm,
    fertilizerCost,
    buyFertilizer,
    automationRules,
    automationUnlocked,
    setAutomation,
    mineLayer,
    nextMineLayer,
    blockHp,
    mineDamage,
    orePerMine,
    gemVeinEvery,
    workshopUnlocked,
    workshopUnlockFertilizer,
    toyRecipes,
    toyCost,
    canCraftToy,
    craftToy,
    tapsPerTap,
    type ToyId,
    type AutomationId,
    type Research,
    type ResearchUpgrade,
} from './research'

const worldCards = [
    {
        id: 'crystal',
        name: 'Crystal World',
        path: 'M3 8 8 3h8l5 5-9 13z M3 8h18 M8 3l4 18 4-18',
    },
    {
        id: 'lab',
        name: 'Whisker Lab',
        path: 'M9 3h6m-5 0v7l-6 9a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2l-6-9V3M7 15h10',
    },
    {
        id: 'mine',
        name: 'Catnip Mine',
        path: 'm5 20 12-12M4 7c5-5 12-5 17 2M12 4l7 8',
    },
    {
        id: 'farm',
        name: 'Moonbeam Farm',
        path: 'M12 21v-9m0 3C5 15 3 11 3 6c6 0 9 3 9 9Zm0-3c0-5 3-8 9-9 0 6-2 9-9 9Z',
    },
    {
        id: 'workshop',
        name: 'Toy Workshop',
        path: 'M4 10h16v10H4zM3 6h18v4H3zM12 6v14M12 6C10 3 7 3 7 5s3 1 5 1m0 0c2-3 5-3 5-1s-3 1-5 1',
    },
    {
        id: 'room',
        name: 'Cat Room',
        path: 'M3 11 12 3l9 8M5 10v11h14V10M10 21v-6h4v6',
    },
    {
        id: 'cafe',
        name: 'Purr & Pour',
        path: 'M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Zm13 1h2a2 2 0 0 1 0 4h-2M3 21h16M8 3v2m5-2v2',
    },
    {
        id: 'rooftop',
        name: 'Rooftop Trails',
        path: 'M2 20h20M3 17l5-6 4 4 4-8 5 10M10 5a3 3 0 1 0 4 4',
    },
    {
        id: 'pier',
        name: 'Whisker Pier',
        path: 'M3 12c5-8 12-8 15 0-3 8-10 8-15 0Zm15 0 4-4v8Zm-9-1v1',
    },
    {
        id: 'theatre',
        name: 'Pawprint Theatre',
        path: 'M3 4h18v16H3zM3 4c0 7 3 10 7 10M21 4c0 7-3 10-7 10M3 17h18',
    },
] as const

function CafeWorld({
    game,
    setGame,
}: {
    game: Save
    setGame: Dispatch<SetStateAction<Save>>
}) {
    const [feedback, setFeedback] = useState('')
    const served = game.cafeServed ?? 0
    const guest = cafeGuests[served]
    const hasToy = (game.research?.toys?.yarn ?? 0) > 0

    function offer(seat: CafeSeat | 'toy') {
        if (!guest) return
        const success = serveCafeGuest(served, seat, hasToy) !== served
        setFeedback(
            success
                ? `${guest.name} settles in and starts to purr.`
                : `${guest.name} isn't interested. Try a different spot.`
        )
        if (success) {
            setGame((state) =>
                (state.cafeServed ?? 0) === served
                    ? { ...state, cafeServed: served + 1 }
                    : state
            )
        }
    }

    return (
        <section className="cat-room" aria-label="Café guests">
            <p>
                Find the right spot for each guest. Welcome all three to unlock
                a decoration for the Cat Room.
            </p>
            <p>
                Happy guests: {served} / {cafeRewardGoal}
            </p>
            {guest ? (
                <>
                    <h3>{guest.name}</h3>
                    <p>{guest.hint}</p>
                    <div
                        className="room-options"
                        role="group"
                        aria-label="Guest options"
                    >
                        <button type="button" onClick={() => offer('play')}>
                            Play corner
                        </button>
                        <button type="button" onClick={() => offer('quiet')}>
                            Quiet booth
                        </button>
                        {hasToy && (
                            <button type="button" onClick={() => offer('toy')}>
                                Offer workshop yarn
                            </button>
                        )}
                    </div>
                </>
            ) : (
                <p>The Café cushion is now available in the Cat Room!</p>
            )}
            <p role="status">{feedback}</p>
        </section>
    )
}

const resourceNames = { ore: 'Ore', crops: 'Crops', points: 'RP' } as const

export function ResearchScreen({
    game,
    setGame,
    onClose,
}: {
    game: Save
    setGame: Dispatch<SetStateAction<Save>>
    onClose: () => void
}) {
    const [world, setWorld] = useState<
        (typeof worldCards)[number]['id'] | null
    >(null)
    const progress = game.research ?? initialResearch
    const decor = game.roomDecor ?? 'mat'
    const decoration = roomDecorations[decor]
    const [now, setNow] = useState(Date.now)
    useEffect(() => {
        if (world !== 'farm') return
        const refresh = () => setNow(Date.now())
        refresh()
        const timer = window.setInterval(refresh, 250)
        return () => window.clearInterval(timer)
    }, [world])
    const remaining = Math.max(
        0,
        Math.ceil((progress.cropReadyAt - now) / 1000)
    )
    const update = (action: (state: Research) => Research) =>
        setGame((state) => {
            if (catsValue(state.total).lt(gemUnlockCats)) return state
            const before = state.research ?? initialResearch
            const research = action(before)
            return before === research ? state : { ...state, research }
        })
    const requirements = {
        crystal: catsValue(game.total).gte(gemUnlockCats)
            ? null
            : 'Earn 1,000 Cats',
        lab: labUnlocked(progress) ? null : `Collect ${labUnlockGems} Gems`,
        mine: mineUnlocked(progress) ? null : 'Crystal Lenses rank 2',
        farm: farmUnlocked(progress) ? null : 'Pickaxe level 2',
        workshop: workshopUnlocked(progress)
            ? null
            : `Fertilizer rank ${workshopUnlockFertilizer}`,
        room: null,
        cafe: null,
        rooftop: null,
        pier: null,
        theatre: null,
    }
    const layer = mineLayer(progress.depth)
    const resource =
        world === 'mine'
            ? 'ore'
            : world === 'farm'
              ? 'crops'
              : world === 'lab'
                ? 'points'
                : null
    const boost = resource ? resourceBoost(progress, resource) : null
    const potentialBoost = resource
        ? stockpileMultiplier(progress[resource])
        : null
    const resourceName =
        resource === 'ore'
            ? 'Ore'
            : resource === 'crops'
              ? 'Crops'
              : 'Research Points'
    const nextLayer = nextMineLayer(progress.depth)
    const hp = blockHp(progress.depth)
    return (
        <section className="worlds-hud" aria-label="Worlds">
            <div className="worlds-balances" aria-label="Currencies">
                <span>{formatCats(game.cats)} Cats</span>
                <span>{formatCats(progress.gems)} Gems</span>
                <span>{formatCats(progress.points)} RP</span>
                <span>{formatCats(progress.ore)} Ore</span>
                <span>{formatCats(progress.crops)} Crops</span>
            </div>
            <div
                className={`worlds-panel${world === 'crystal' ? ' worlds-panel--crystal' : ''}`}
            >
                <header className="worlds-header">
                    {world && (
                        <button
                            className="worlds-back"
                            onClick={() => setWorld(null)}
                        >
                            Back to Worlds
                        </button>
                    )}
                    <h2>
                        {worldCards.find((card) => card.id === world)?.name ??
                            'Worlds'}
                    </h2>
                    <button
                        className="icon close worlds-close"
                        aria-label="Close worlds"
                        onClick={onClose}
                    >
                        <img src={`${imageAssets}close.png`} alt="" />
                    </button>
                </header>
                {!world ? (
                    <nav className="worlds-grid" aria-label="World selection">
                        {worldCards.map((card) => {
                            const requirement = requirements[card.id]
                            return (
                                <button
                                    key={card.id}
                                    className={`world-tile world-tile--${card.id}`}
                                    disabled={requirement !== null}
                                    onClick={() => setWorld(card.id)}
                                >
                                    <span className="world-tile-icon">
                                        <svg
                                            viewBox="0 0 24 24"
                                            aria-hidden="true"
                                        >
                                            <path d={card.path} />
                                        </svg>
                                        {requirement && (
                                            <svg
                                                className="world-tile-lock"
                                                viewBox="0 0 24 24"
                                                aria-hidden="true"
                                            >
                                                <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                                                <rect
                                                    x="5"
                                                    y="11"
                                                    width="14"
                                                    height="10"
                                                    rx="2"
                                                />
                                                <path d="M12 15v3" />
                                            </svg>
                                        )}
                                    </span>
                                    <strong>{card.name}</strong>
                                    {requirement && (
                                        <small>{requirement}</small>
                                    )}
                                </button>
                            )
                        })}
                    </nav>
                ) : (
                    <div className="worlds-detail">
                        {resource && (
                            <p>
                                {resourceName} boost:{' '}
                                {boost ? 'Active' : 'Locked'}.
                                {potentialBoost &&
                                    ` ${boost ? 'Current' : 'With your current stockpile'}: ×${potentialBoost.toSignificantDigits(4)} (+${potentialBoost.minus(1).times(100).toSignificantDigits(4)}%) Cats per click and per second.`}
                                {!boost &&
                                    ' Max out the upgrades in this world to activate it.'}
                            </p>
                        )}
                        {world === 'room' ? (
                            <section className="cat-room" aria-label="Cat Room">
                                <p>
                                    Unlock decorations with lifetime Cats or by
                                    welcoming guests at Purr &amp; Pour.
                                    Decorations stay after prestige.
                                </p>
                                <div className="room-cat-preview">
                                    <img
                                        src={`${imageAssets}cat${game.cat + 1}.${extensions[game.cat]}`}
                                        alt={`Cat ${game.cat + 1}`}
                                    />
                                    <span
                                        className="cat-decor"
                                        aria-hidden="true"
                                    >
                                        {decoration.icon}
                                    </span>
                                </div>
                                <p role="status">
                                    {decoration.icon} {decoration.reaction}
                                </p>
                                <div
                                    className="room-options"
                                    role="group"
                                    aria-label="Decorations"
                                >
                                    {roomDecorIds.map((id) => {
                                        const item = roomDecorations[id]
                                        const unlocked = roomDecorUnlocked(
                                            id,
                                            game.total,
                                            game.cafeServed,
                                            game.sideProgress
                                        )
                                        return (
                                            <button
                                                key={id}
                                                type="button"
                                                disabled={!unlocked}
                                                aria-pressed={decor === id}
                                                onClick={() =>
                                                    setGame((state) => ({
                                                        ...state,
                                                        roomDecor:
                                                            restoreRoomDecor(
                                                                id,
                                                                state.total,
                                                                state.cafeServed,
                                                                state.sideProgress
                                                            ),
                                                    }))
                                                }
                                            >
                                                <span aria-hidden="true">
                                                    {item.icon}
                                                </span>{' '}
                                                {item.name}
                                                <small>
                                                    {!unlocked
                                                        ? id in roomRewardHints
                                                            ? roomRewardHints[
                                                                  id as keyof typeof roomRewardHints
                                                              ]
                                                            : `${formatCats(item.goal)} lifetime Cats`
                                                        : decor === id
                                                          ? 'Equipped'
                                                          : 'Equip'}
                                                </small>
                                            </button>
                                        )
                                    })}
                                </div>
                            </section>
                        ) : world === 'cafe' ? (
                            <CafeWorld game={game} setGame={setGame} />
                        ) : world === 'rooftop' ? (
                            <RooftopWorld game={game} setGame={setGame} />
                        ) : world === 'pier' ? (
                            <PierWorld game={game} setGame={setGame} />
                        ) : world === 'theatre' ? (
                            <TheatreWorld game={game} setGame={setGame} />
                        ) : world === 'crystal' ? (
                            <div className="crystal-stage">
                                <button
                                    className="crystal-target"
                                    aria-label="Grow gem"
                                    onClick={() => update(tapCrystal)}
                                >
                                    <svg
                                        viewBox="0 0 100 120"
                                        aria-hidden="true"
                                    >
                                        <path
                                            fill="#9e60fa"
                                            d="M50 4 94 56 50 116 6 56Z"
                                        />
                                        <path
                                            fill="#d9b8ff"
                                            d="m50 4 44 52-44-8Z"
                                        />
                                        <path
                                            fill="#5941bc"
                                            d="M6 56 50 4v44Z"
                                        />
                                        <path
                                            fill="#6c4ce6"
                                            d="m6 56 44-8v68Z"
                                        />
                                        <path
                                            fill="none"
                                            stroke="#1c103e"
                                            strokeWidth="4"
                                            strokeLinejoin="round"
                                            d="M50 4 94 56 50 116 6 56Z M50 4v112M6 56l44-8 44 8"
                                        />
                                    </svg>
                                </button>
                                <div className="crystal-growth">
                                    <strong>Grow Gem</strong>
                                    <span>
                                        Gem boost: ×
                                        {gemMultiplier(progress.gems)
                                            .toSignificantDigits(3)
                                            .toString()}{' '}
                                        Cats per click and per second
                                    </span>
                                    <progress
                                        aria-label="Next Gem"
                                        value={progress.taps}
                                        max={gemGoal(progress)}
                                    />
                                    <span>
                                        {progress.taps} / {gemGoal(progress)}{' '}
                                        taps · +{gemsPerCycle(progress)} Gems
                                        when full
                                        {tapsPerTap(progress) > 1 &&
                                            ` · ${tapsPerTap(progress)} per tap`}
                                    </span>
                                </div>
                            </div>
                        ) : world === 'farm' ? (
                            farmUnlocked(progress) ? (
                                <>
                                    <p>
                                        {progress.crops} Crops · Fertilizer rank{' '}
                                        {progress.fertilizer} / 15
                                    </p>
                                    <button
                                        disabled={remaining > 0}
                                        onClick={() => {
                                            const time = Date.now()
                                            setNow(time)
                                            update((state) =>
                                                tendFarm(state, time)
                                            )
                                        }}
                                    >
                                        {progress.cropReadyAt === 0
                                            ? 'Plant seeds'
                                            : remaining > 0
                                              ? `Growing · ${remaining}s`
                                              : `Harvest · +${cropsPerHarvest(progress)} Crops`}
                                    </button>{' '}
                                    <button
                                        disabled={
                                            progress.fertilizer >= 15 ||
                                            new Decimal(progress.crops).lt(
                                                fertilizerCost(progress)
                                            )
                                        }
                                        onClick={() => update(buyFertilizer)}
                                    >
                                        {progress.fertilizer >= 15
                                            ? 'Maxed out'
                                            : `Fertilizer · ${fertilizerCost(progress)} Crops`}
                                    </button>
                                    <p>
                                        Each Fertilizer rank adds 1 Ore per hit
                                        in Catnip Mine.
                                    </p>
                                    <fieldset>
                                        <legend>Automation</legend>
                                        <p>
                                            Helpers act every 5 seconds while
                                            the game is active.
                                        </p>
                                        {(
                                            Object.keys(
                                                automationRules
                                            ) as AutomationId[]
                                        ).map((id) => {
                                            const rule = automationRules[id]
                                            const unlocked = automationUnlocked(
                                                progress,
                                                id
                                            )
                                            return (
                                                <label
                                                    key={id}
                                                    style={{ display: 'block' }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        disabled={!unlocked}
                                                        checked={
                                                            unlocked &&
                                                            progress
                                                                .automation?.[
                                                                id
                                                            ] === true
                                                        }
                                                        onChange={(event) => {
                                                            const enabled =
                                                                event
                                                                    .currentTarget
                                                                    .checked
                                                            update((state) =>
                                                                setAutomation(
                                                                    state,
                                                                    id,
                                                                    enabled
                                                                )
                                                            )
                                                        }}
                                                    />{' '}
                                                    {rule.name} · {rule.detail}
                                                    {!unlocked &&
                                                        ` · Requires Fertilizer rank ${rule.fertilizer}`}
                                                </label>
                                            )
                                        })}
                                    </fieldset>
                                </>
                            ) : (
                                <p>
                                    Upgrade the pickaxe to level 2 to unlock the
                                    farm.
                                </p>
                            )
                        ) : world === 'workshop' ? (
                            workshopUnlocked(progress) ? (
                                <>
                                    <p>
                                        Craft toys from your world resources.
                                        Each toy you craft costs twice as much
                                        as the last one.
                                    </p>
                                    <ul className="workshop-list">
                                        {(
                                            Object.keys(toyRecipes) as ToyId[]
                                        ).map((id) => {
                                            const toy = toyRecipes[id]
                                            const owned = progress.toys[id]
                                            const maxed = owned >= toy.cap
                                            return (
                                                <li key={id}>
                                                    <strong>{toy.name}</strong>{' '}
                                                    · {owned}/{toy.cap}
                                                    <p>{toy.description}.</p>
                                                    <button
                                                        disabled={
                                                            !canCraftToy(
                                                                progress,
                                                                id
                                                            )
                                                        }
                                                        onClick={() =>
                                                            update((state) =>
                                                                craftToy(
                                                                    state,
                                                                    id
                                                                )
                                                            )
                                                        }
                                                    >
                                                        {maxed
                                                            ? 'Maxed out'
                                                            : `Craft · ${toyCost(
                                                                  progress,
                                                                  id
                                                              )
                                                                  .map(
                                                                      ([
                                                                          resource,
                                                                          amount,
                                                                      ]) =>
                                                                          `${formatCats(amount)} ${resourceNames[resource]}`
                                                                  )
                                                                  .join(
                                                                      ' + '
                                                                  )}`}
                                                    </button>
                                                </li>
                                            )
                                        })}
                                    </ul>
                                </>
                            ) : (
                                <p>
                                    Reach Fertilizer rank{' '}
                                    {workshopUnlockFertilizer} in Moonbeam Farm
                                    to open the workshop.
                                </p>
                            )
                        ) : world === 'mine' ? (
                            mineUnlocked(progress) ? (
                                <>
                                    <p>
                                        {formatCats(progress.ore)} Ore · Pickaxe
                                        level {progress.pickaxe} / 15
                                    </p>
                                    <div className="mine-block">
                                        <strong>
                                            {layer.name} · Depth{' '}
                                            {progress.depth}
                                        </strong>
                                        <progress
                                            aria-label="Block health"
                                            value={hp - progress.blockDamage}
                                            max={hp}
                                        />
                                        <span>
                                            {hp - progress.blockDamage} / {hp}{' '}
                                            HP · {mineDamage(progress)} damage
                                            per hit
                                        </span>
                                        <span>
                                            {nextLayer
                                                ? `${nextLayer.name} at depth ${nextLayer.depth} · `
                                                : ''}
                                            +1 Gem every {gemVeinEvery} depth
                                        </span>
                                    </div>
                                    <p>
                                        Block reward: {orePerMine(progress)} Ore
                                        ({mineLayer(progress.depth).ore}).
                                        Nothing drops until the block breaks.
                                    </p>
                                    <button onClick={() => update(mineOre)}>
                                        Hit {mineLayer(progress.depth).ore}{' '}
                                        block
                                    </button>{' '}
                                    <button
                                        disabled={
                                            progress.pickaxe >= 15 ||
                                            new Decimal(progress.ore).lt(
                                                pickaxeCost(progress)
                                            )
                                        }
                                        onClick={() => update(buyPickaxe)}
                                    >
                                        {progress.pickaxe >= 15
                                            ? 'Maxed out'
                                            : `Upgrade pickaxe · ${pickaxeCost(progress)} Ore`}
                                    </button>
                                    <p>
                                        Each pickaxe upgrade adds 1 Ore and 1
                                        damage per hit and 1 RP per experiment.
                                        Deeper layers are tougher but yield ×
                                        {layer.yield} Ore.
                                    </p>
                                </>
                            ) : (
                                <p>
                                    Reach rank 2 in Crystal Lenses to unlock the
                                    mine.
                                </p>
                            )
                        ) : labUnlocked(progress) ? (
                            <>
                                <p>{progress.points} Research Points</p>
                                <button onClick={() => update(runExperiment)}>
                                    Run experiment · +
                                    {pointsPerExperiment(progress)} RP
                                </button>
                                <ul>
                                    {(
                                        Object.keys(
                                            researchUpgrades
                                        ) as ResearchUpgrade[]
                                    ).map((id) => {
                                        const item = researchUpgrades[id]
                                        const rank = progress.ranks[id]
                                        const cost = researchCost(progress, id)
                                        const maxed = rank >= item.cap
                                        return (
                                            <li key={id}>
                                                <strong>{item.name}</strong> ·{' '}
                                                {rank}/{item.cap}
                                                <p>
                                                    {item.description} per rank.
                                                </p>
                                                <button
                                                    disabled={
                                                        maxed ||
                                                        new Decimal(
                                                            progress.points
                                                        ).lt(cost)
                                                    }
                                                    onClick={() =>
                                                        update((state) =>
                                                            buyResearch(
                                                                state,
                                                                id
                                                            )
                                                        )
                                                    }
                                                >
                                                    {maxed
                                                        ? 'Maxed out'
                                                        : `Upgrade · ${cost.toString()} RP`}
                                                </button>
                                            </li>
                                        )
                                    })}
                                </ul>
                            </>
                        ) : (
                            <p>
                                Collect {labUnlockGems} Gems to unlock the lab.
                                You have {progress.gems}.
                            </p>
                        )}
                        {extraUpgradeIds
                            .filter((id) => extraUpgrades[id].world === world)
                            .map((id) => {
                                const item = extraUpgrades[id]
                                const rank = extraRank(progress, id)
                                return (
                                    <section
                                        key={id}
                                        className="generators"
                                        aria-label={item.name}
                                    >
                                        <h3>
                                            {item.name} · {rank}/{item.cap}
                                        </h3>
                                        <p>
                                            {item.effect} per rank.
                                            {id === 'prism' &&
                                                ' Three Gems are reserved to keep the lab unlocked.'}
                                        </p>
                                        <button
                                            disabled={
                                                !canBuyExtra(progress, id)
                                            }
                                            onClick={() =>
                                                update((state) =>
                                                    buyExtraUpgrade(state, id)
                                                )
                                            }
                                        >
                                            {rank >= item.cap
                                                ? 'Maxed out'
                                                : `Upgrade · ${extraUpgradeCost(progress, id)} ${item.resource === 'gems' ? 'Gems' : resourceNames[item.resource]}`}
                                        </button>
                                    </section>
                                )
                            })}
                    </div>
                )}
            </div>
        </section>
    )
}
