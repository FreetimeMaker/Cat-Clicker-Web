import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import Decimal from 'decimal.js'
import { catsValue, formatCats, imageAssets, type Save } from './game-model'
import {
    buyResearch,
    gemGoal,
    gemMultiplier,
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
    orePerHit,
    automationRules,
    automationUnlocked,
    setAutomation,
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
] as const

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
    }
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
                        {world === 'crystal' ? (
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
                                        taps · +1 Gem when full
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
                                              : 'Harvest · +3 Crops'}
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
                                                    {rule.name}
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
                        ) : world === 'mine' ? (
                            mineUnlocked(progress) ? (
                                <>
                                    <p>
                                        {progress.ore} Ore · Pickaxe level{' '}
                                        {progress.pickaxe} / 15
                                    </p>
                                    <button onClick={() => update(mineOre)}>
                                        Mine · +{orePerHit(progress)} Ore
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
                                        Each pickaxe upgrade adds 1 Ore per hit
                                        and 1 RP per experiment.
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
                                    Run experiment · +{1 + progress.pickaxe} RP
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
                    </div>
                )}
            </div>
        </section>
    )
}
