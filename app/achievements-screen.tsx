import type { useCatClicker } from './use-cat-clicker'
import { achievementRewards, wholeCats } from './game-model'

type Props = Pick<ReturnType<typeof useCatClicker>, 'game' | 'progress'>

export function AchievementsScreen({ game, progress }: Props) {
    return (
        <section className="changes" aria-label="Achievements">
            <h2>Achievements</h2>
            <p>
                {
                    progress.filter((entry) => entry.progress >= entry.target)
                        .length
                }{' '}
                / {progress.length} unlocked
            </p>
            <ul>
                {progress.map(({ id, name, description, progress, target }) => {
                    const reward = achievementRewards[id]
                    return (
                        <li key={id}>
                            <strong>{name}</strong> — {description}{' '}
                            {progress >= target
                                ? 'Unlocked'
                                : `(${wholeCats.format(progress)} / ${wholeCats.format(target)})`}
                            {reward
                                ? ` · +${wholeCats.format(reward)} Cats${game.rewards?.[id] ? ' received' : ''}`
                                : ''}
                        </li>
                    )
                })}
            </ul>
        </section>
    )
}
