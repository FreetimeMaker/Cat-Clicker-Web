import type { useCatClicker } from './use-cat-clicker'
import {
    type PrestigeNode,
    prestigeTree,
    prestigeNodeIds,
    prestigePoints,
    unlockPrestigeNode,
    resetPrestigeTree,
    effectiveClick,
    effectiveRate,
    startingCats,
    formatCats,
} from './game-model'

type Props = Pick<ReturnType<typeof useCatClicker>, 'game' | 'setGame'>

function children(parent: PrestigeNode | null) {
    return prestigeNodeIds.filter((id) => prestigeTree[id].parent === parent)
}

export function PrestigeTreeScreen({ game, setGame }: Props) {
    const owned = game.prestigeNodes ?? []
    const points = prestigePoints(game)

    // An upgrade only appears once the upgrade it requires has been bought.
    function visibleChildren(parent: PrestigeNode | null) {
        if (parent && !owned.includes(parent)) return []
        return children(parent)
    }

    function renderNode(id: PrestigeNode) {
        const node = prestigeTree[id]
        const unlocked = owned.includes(id)
        const state = unlocked
            ? 'unlocked'
            : points >= node.cost
              ? 'available'
              : 'locked'
        const next = visibleChildren(id)
        return (
            <li key={id}>
                <button
                    className={`prestige-node prestige-node--${state}`}
                    disabled={state !== 'available'}
                    aria-pressed={unlocked}
                    onClick={() =>
                        setGame((current) => unlockPrestigeNode(current, id))
                    }
                >
                    <strong>{node.name}</strong>
                    <span>{node.description}</span>
                    <small>
                        {unlocked
                            ? 'Unlocked'
                            : `${node.cost} point${node.cost === 1 ? '' : 's'}`}
                    </small>
                </button>
                {next.length > 0 && <ul>{next.map(renderNode)}</ul>}
            </li>
        )
    }

    return (
        <section className="changes prestige-tree" aria-label="Prestige tree">
            <h2>Prestige Tree</h2>
            <p role="status">
                {points} / {game.prestige ?? 0} prestige points available
            </p>
            {(game.prestige ?? 0) === 0 && (
                <p>Collect every cat and prestige to earn your first point.</p>
            )}
            <p className="prestige-summary">
                {formatCats(effectiveClick(game))} Cats/click ·{' '}
                {formatCats(effectiveRate(game))} Cats/second
                {startingCats(owned) > 0 &&
                    ` · ${formatCats(startingCats(owned))} starting Cats`}
            </p>
            <ul className="prestige-branches">
                {visibleChildren(null).map(renderNode)}
            </ul>
            {owned.length > 0 && (
                <button
                    className="prestige-reset"
                    onClick={() => setGame(resetPrestigeTree)}
                >
                    Refund all points
                </button>
            )}
        </section>
    )
}
