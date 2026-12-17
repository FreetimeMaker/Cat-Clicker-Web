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

    function renderNode(id: PrestigeNode) {
        const node = prestigeTree[id]
        const unlocked = owned.includes(id)
        const reachable = !node.parent || owned.includes(node.parent)
        const affordable = points >= node.cost
        const state = unlocked
            ? 'unlocked'
            : reachable && affordable
              ? 'available'
              : 'locked'
        const next = children(id)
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
                            : !reachable
                              ? `Requires ${prestigeTree[node.parent!].name}`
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
                <p>
                    Collect every cat and prestige to earn your first point.
                </p>
            )}
            <p className="prestige-summary">
                {formatCats(effectiveClick(game))} Cats/click ·{' '}
                {formatCats(effectiveRate(game))} Cats/second
                {startingCats(owned) > 0 &&
                    ` · ${formatCats(startingCats(owned))} starting Cats`}
            </p>
            <ul className="prestige-branches">{children(null).map(renderNode)}</ul>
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
