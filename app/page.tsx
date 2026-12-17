'use client'

import { ShopScreen } from './shop-screen'
import { AchievementsScreen } from './achievements-screen'
import { PrestigeTreeScreen } from './prestige-tree-screen'
import { useCatClicker } from './use-cat-clicker'
import {
    imageAssets,
    extensions,
    formatCats,
    initial,
    catUpgradeItem,
    isMaxed,
    shopPrice,
    earn,
    addCats,
    restartWithPrestige,
    effectiveClick,
    startingCats,
    prestigePoints,
    levelProgress,
    maxLevel,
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
        language,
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

    const level = levelProgress(game.total)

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
            {screen === 'game' && (
                <button
                    className="playgama-mute"
                    lang={language}
                    type="button"
                    aria-pressed={muted}
                    onClick={toggleMute}
                >
                    {language === 'de' ? 'Stumm' : 'Mute'}
                </button>
            )}
            {screen === 'game' && !firstAutoclicker && (
                <p
                    className="playgama-hint"
                    lang={language}
                    style={{ top: `${52 + height / 9}%` }}
                >
                    {game.total < 1
                        ? language === 'de'
                            ? 'Tippe auf die Katze!'
                            : 'Tap the cat!'
                        : game.cats >= shopPrice(game, 0)
                          ? language === 'de'
                              ? 'Kaufe den ersten Autoclicker im Shop.'
                              : 'Buy your first autoclicker in the shop.'
                          : language === 'de'
                            ? `Sammle ${formatCats(shopPrice(game, 0))} Cats für den ersten Autoclicker.`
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
                    <span className="version">V1.0.0</span>
                    <span className="score" title={fullScore}>
                        {score}
                    </span>
                    <div className="level-bar">
                        <label htmlFor="level-progress">
                            Level {level.level}
                            {level.level > 1 &&
                                ` · +${level.level - 1} Cats/click`}
                        </label>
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
                        disabled={!ready}
                        onClick={() => {
                            setGame((state) => {
                                const click = effectiveClick(state)
                                return earn(
                                    state,
                                    visitor === 'boosted'
                                        ? addCats(click, click)
                                        : click
                                )
                            })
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
                    </button>
                    <aside
                        className="round-progress"
                        aria-label="Round progress"
                    >
                        {isMaxed(game, catUpgradeItem) ? (
                            <button
                                disabled={(game.prestige ?? 0) >= 10}
                                onClick={() => setConfirmPrestige(true)}
                            >
                                {(game.prestige ?? 0) >= 10
                                    ? 'Prestige maxed'
                                    : 'Prestige'}
                            </button>
                        ) : (
                            <>
                                <label htmlFor="next-cat-progress">
                                    {formatCats(
                                        Math.max(
                                            0,
                                            shopPrice(game, catUpgradeItem) -
                                                game.cats
                                        )
                                    )}{' '}
                                    Cats to next cat
                                </label>
                                <progress
                                    id="next-cat-progress"
                                    max={shopPrice(game, catUpgradeItem)}
                                    value={Math.min(
                                        game.cats,
                                        shopPrice(game, catUpgradeItem)
                                    )}
                                />
                            </>
                        )}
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
                    {confirmPrestige && (
                        <section
                            className="prestige-confirm"
                            role="dialog"
                            aria-label="Confirm prestige"
                        >
                            <p>
                                Start over with{' '}
                                {1 + Math.min(10, (game.prestige ?? 0) + 1)}{' '}
                                base Cats per click and 1 new prestige tree
                                point. Your balance, upgrades and current cat
                                reset. Achievements, prestige tree and lifetime
                                score stay.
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
                            <button onClick={() => setConfirmPrestige(false)}>
                                Cancel
                            </button>
                        </section>
                    )}
                    <nav className="game-links" aria-label="Game information">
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
                            bridge.leaderboards.type !== 'not_available' && (
                                <button
                                    className="bridge-leaderboard"
                                    onClick={() => void openLeaderboard()}
                                >
                                    Leaderboard
                                </button>
                            )}
                    </nav>
                </>
            )}
            {screen !== 'game' && screen !== 'shop' && (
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
                    <h1>V1.0.0</h1>
                    <h2>Changed</h2>
                    <ul>
                        <li>Initial Release of the Web Version.</li>
                    </ul>
                </div>
            )}
            {screen === 'prestige' && <PrestigeTreeScreen {...controller} />}
            {screen === 'achievements' && (
                <AchievementsScreen {...controller} />
            )}
        </main>
    )
}
