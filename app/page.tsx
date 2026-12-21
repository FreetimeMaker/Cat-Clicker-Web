'use client'

import { ShopScreen } from './shop-screen'
import { AchievementsScreen } from './achievements-screen'
import { PrestigeTreeScreen } from './prestige-tree-screen'
import { ResearchScreen } from './research-screen'

import { useCatClicker } from './use-cat-clicker'
import { version } from '../package.json'
import {
    imageAssets,
    extensions,
    formatCats,
    catsValue,
    boundedCats,
    initial,
    catUpgradeItem,
    clickUpgradeItem,
    isMaxed,
    shopPrice,
    manualClick,
    purrSettings,
    roomDecorations,
    restartWithPrestige,
    effectiveClick,
    startingCats,
    prestigePoints,
    maxPrestige,
    levelProgress,
    maxLevel,
    levelBonus,
    levelMilestoneMultiplier,
    effectiveRate,
} from './game-model'

export default function Home() {
    const controller = useCatClicker()
    const {
        game,
        setGame,
        ready,
        bridge,
        startupError,
        storageAvailable,
        paused,
        muted,
        entries,
        boardStatus,
        boardBusy,
        screen,
        setScreen,
        shopScroll,
        visitor,
        setVisitor,
        confirmPrestige,
        setConfirmPrestige,
        offlineGain,
        setOfflineGain,
        firstAutoclicker,
        toggleMute,
        closeScreen,
        openLeaderboard,
        sound,
        cat,
        width,
        height,
        score,
        fullScore,
    } = controller

    const level = levelProgress(boundedCats(game.total))
    const bonus = levelBonus(level.level)
    const purrActive = Boolean(game.purr?.until)
    const purrTarget = purrSettings(game).target
    const decor = game.roomDecor ?? 'mat'
    const decoration = roomDecorations[decor]

    if (!ready)
        return startupError ? (
            <p role="alert">
                Cat Clicker could not connect to Playgama. Reload to try again.
            </p>
        ) : null

    return (
        <main
            className={`game game--${screen}`}
            aria-label="Cat Clicker"
            inert={paused}

            onContextMenu={(event) => event.preventDefault()}
        >
            <div className="playfield">
                {screen === 'game' && (
                    <button
                        className="playgama-mute"
                        type="button"

                        onClick={toggleMute}
                    >
                        {muted ? 'Unmute' : 'Mute'}
                    </button>
                )}
                {screen === 'game' && !firstAutoclicker && (
                    <p
                        className="playgama-hint"
                        style={{ top: `${52 + height / 9}%` }}
                    >
                        {catsValue(game.total).lt(1)
                            ? 'Tap the cat!'
                            : game.prices[clickUpgradeItem] ===
                                    initial.prices[clickUpgradeItem] &&
                                game.cat === 0 &&
                                catsValue(game.total).lt(100)
                              ? `Save ${formatCats(shopPrice(game, clickUpgradeItem))} Cats to double your click power in the shop.`
                              : catsValue(game.cats).gte(shopPrice(game, 0))
                                ? 'Buy your first autoclicker in the shop.'
                                : `Earn ${formatCats(shopPrice(game, 0))} Cats for your first autoclicker.`}
                    </p>
                )}
                {!storageAvailable && (
                    <p className="bridge-notice" role="status">
                        Progress cannot be saved in this session.
                    </p>
                )}
                {screen === 'game' && (
                    <>
                        <span className="version">V{version}</span>
                        <span className="score" title={fullScore}>
                            {score}
                        </span>
                        <div className="level-bar">
                            <span className="income">
                                {formatCats(effectiveRate(game))} Cats/s ·{' '}
                                {formatCats(effectiveClick(game))} Cats/click
                            </span>
                            <label htmlFor="level-progress">
                                Level {level.level}
                            </label>
                            <span
                                className="level-bonus"
                                title={`+${bonus.percent}% from levels, ×${levelMilestoneMultiplier} per milestone (${bonus.milestones} reached)`}
                            >
                                ×{bonus.multiplier.toFixed(2)} Cats
                            </span>
                            <progress
                                id="level-progress"
                                max={level.needed || 1}
                                value={level.needed ? level.current : 1}
                            />
                            <small>
                                {level.level >= maxLevel
                                    ? 'Max level'
                                    : `${formatCats(level.remaining)} Cats to level ${level.level + 1}`}
                            </small>
                            {level.level < maxLevel && (
                                <small className="level-milestone">
                                    Milestone ×{levelMilestoneMultiplier} at
                                    level {bonus.nextMilestone}
                                </small>
                            )}
                        </div>
                        <button
                            className="shop"
                            onClick={() => {
                                shopScroll.current = 0
                                setScreen('shop')
                            }}
                        >
                            Shop
                        </button>
                        <button
                            className="cat"
                            aria-label={`Cat ${cat + 1}`}
                            data-decor={decor}
                            disabled={!ready}
                            onClick={() => {
                                const now = Date.now()
                                setGame((state) =>
                                    manualClick(
                                        state,
                                        now,
                                        visitor === 'boosted'
                                    )
                                )
                                sound('Click')
                            }}
                            style={{
                                width: `${width / 8}%`,
                                height: `${height / 4.5}%`,
                            }}
                        >
                            <img
                                src={`${imageAssets}cat${cat + 1}.${extensions[cat]}`}
                                alt=""
                                draggable={false}
                            />
                            <span
                                className="cat-decor"
                                title={decoration.reaction}
                                aria-hidden="true"
                            >
                                {decoration.icon}
                            </span>
                        </button>
                        <aside
                            className="round-progress"
                            aria-label="Round progress"
                        >
                            {isMaxed(game, catUpgradeItem) ? (
                                <button
                                    disabled={
                                        (game.prestige ?? 0) >= maxPrestige
                                    }
                                    onClick={() => setConfirmPrestige(true)}
                                >
                                    {(game.prestige ?? 0) >= maxPrestige
                                        ? 'Prestige maxed'
                                        : 'Prestige'}
                                </button>
                            ) : (
                                <>
                                    <label htmlFor="next-cat-progress">
                                        {formatCats(
                                            Math.max(
                                                0,
                                                shopPrice(
                                                    game,
                                                    catUpgradeItem
                                                ) - boundedCats(game.cats)
                                            )
                                        )}{' '}
                                        Cats to next cat
                                    </label>
                                    <progress
                                        id="next-cat-progress"
                                        max={shopPrice(game, catUpgradeItem)}
                                        value={Math.min(
                                            boundedCats(game.cats),
                                            shopPrice(game, catUpgradeItem)
                                        )}
                                    />
                                </>
                            )}
                            <label htmlFor="purr-progress">
                                {purrActive
                                    ? 'Purr Power: ×2 manual clicks'
                                    : `Purr Power: ${Math.min(game.purr?.charge ?? 0, purrTarget)} / ${purrTarget} clicks`}
                            </label>
                            <progress
                                id="purr-progress"
                                max={purrTarget}
                                value={
                                    purrActive
                                        ? purrTarget
                                        : Math.min(
                                              game.purr?.charge ?? 0,
                                              purrTarget
                                          )
                                }
                            />
                            {visitor === 'available' && (
                                <button onClick={() => setVisitor('boosted')}>
                                    Bonus cat: double Cats per click
                                </button>
                            )}
                            {visitor === 'boosted' && (
                                <span role="status">
                                    Double Cats per click active
                                </span>
                            )}
                        </aside>
                        {offlineGain > 0 && (
                            <section
                                className="prestige-confirm offline-earnings"
                                role="dialog"
                                aria-label="Offline earnings"
                            >
                                <h2>Welcome back!</h2>
                                <p>
                                    Your cats kept working while you were away
                                    and collected {formatCats(offlineGain)}{' '}
                                    Cats.
                                </p>
                                <button onClick={() => setOfflineGain(0)}>
                                    Collect
                                </button>
                            </section>
                        )}
                        {confirmPrestige && (
                            <section
                                className="prestige-confirm"
                                role="dialog"
                                aria-label="Confirm prestige"
                            >
                                <p>
                                    Start over with{' '}
                                    {1 +
                                        Math.min(
                                            maxPrestige,
                                            (game.prestige ?? 0) + 1
                                        )}{' '}
                                    base Cats per click and 1 new prestige tree
                                    point. Your balance, upgrades, generators
                                    and current cat reset. Achievements,
                                    prestige tree and lifetime score stay.
                                    {startingCats(game.prestigeNodes) > 0 &&
                                        ` You start with ${formatCats(startingCats(game.prestigeNodes))} Cats.`}
                                </p>
                                <button
                                    onClick={() => {
                                        setGame(restartWithPrestige)
                                        setConfirmPrestige(false)
                                        setVisitor('waiting')
                                    }}
                                >
                                    Start new round
                                </button>{' '}
                                <button
                                    onClick={() => setConfirmPrestige(false)}
                                >
                                    Cancel
                                </button>
                            </section>
                        )}
                        <nav
                            className="game-links"
                            aria-label="Game information"
                        >
                            <button
                                className="changelog"
                                onClick={() => setScreen('changelog')}
                            >
                                Changelog
                            </button>
                            <button
                                className="bridge-leaderboard achievements-button"
                                onClick={() => setScreen('achievements')}
                            >
                                Achievements
                            </button>
                            <button
                                className="bridge-leaderboard"
                                onClick={() => setScreen('prestige')}
                            >
                                Prestige Tree
                                {prestigePoints(game) > 0 &&
                                    ` (${prestigePoints(game)})`}
                            </button>
                            {bridge &&
                                bridge.leaderboards.type !==
                                    'not_available' && (
                                    <button
                                        className="bridge-leaderboard"
                                        onClick={() => void openLeaderboard()}
                                    >
                                        Leaderboard
                                    </button>
                                )}
                            <button
                                className="bridge-leaderboard"
                                onClick={() => setScreen('research')}
                            >
                                Worlds
                            </button>
                        </nav>
                    </>
                )}
                {screen !== 'game' &&
                    screen !== 'shop' &&
                    screen !== 'research' && (
                        <button
                            className="icon close"
                            aria-label="Close"
                            onClick={closeScreen}
                        >
                            <img src={`${imageAssets}close.png`} alt="" />
                        </button>
                    )}
                {screen === 'shop' && <ShopScreen {...controller} />}
                {screen === 'leaderboard' && (
                    <section className="changes" aria-label="Leaderboard">
                        <h2>Leaderboard</h2>
                        <p role="status">
                            {boardStatus ||
                                (entries.length === 0
                                    ? 'No scores to display.'
                                    : '')}
                        </p>
                        <ol>
                            {entries.map((entry) => (
                                <li key={entry.id} value={entry.rank}>
                                    {entry.name || 'Player'}:{' '}
                                    {formatCats(entry.score)}
                                </li>
                            ))}
                        </ol>
                    </section>
                )}
                {screen === 'changelog' && (
                    <div className="changes">
                        <h1>V1.1.0</h1>
                        <h2>Added</h2>
                        <ul>
                            <li>
                                Worlds: Crystal World, Whisker Lab, Catnip Mine
                                and Moonbeam Farm with Gems, Research Points,
                                Ore, Crops and automatic helpers.
                            </li>
                            <li>Prestige and a Prestige Tree.</li>
                            <li>Cat generators in the shop.</li>
                            <li>A level bar with milestone bonuses.</li>
                            <li>A shop sidebar on large screens.</li>
                            <li>New achievements.</li>
                        </ul>
                        <h2>Changed</h2>
                        <ul>
                            <li>Support for much larger Cat numbers.</li>
                            <li>
                                Ads now appear only after every third closed
                                panel.
                            </li>
                        </ul>
                        <h1>V1.0.0</h1>
                        <h2>Changed</h2>
                        <ul>
                            <li>Initial Release of the Web Version.</li>
                        </ul>
                    </div>
                )}
                {screen === 'research' && (
                    <ResearchScreen
                        game={game}
                        setGame={setGame}
                        onClose={closeScreen}
                    />
                )}
                {screen === 'prestige' && (
                    <PrestigeTreeScreen {...controller} />
                )}
                {screen === 'achievements' && (
                    <AchievementsScreen {...controller} />
                )}
            </div>
            {screen === 'game' && (
                <aside className="desktop-shop" aria-label="Store">
                    <ShopScreen {...controller} embedded />
                </aside>
            )}
        </main>
    )
}
