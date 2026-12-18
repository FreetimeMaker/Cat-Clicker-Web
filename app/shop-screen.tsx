import type { useCatClicker } from './use-cat-clicker'
import {
    imageAssets,
    shops,
    isMaxed,
    shopPrice,
    purchase,
    formatCats,
    catsValue,
    wholeCats,
    catUpgradeItem,
    clickUpgradeItem,
    generators,
    generatorCounts,
    generatorRates,
    generatorBulk,
    generatorRevealed,
    generatorMultiplier,
    nextGeneratorMilestone,
    buyGenerator,
    incomeMultiplier,
    buyIncomeUpgrade,
    incomeUpgradeCost,
    maxIncomeRank,
    buyAmounts,
} from './game-model'

type Props = Pick<
    ReturnType<typeof useCatClicker>,
    | 'game'
    | 'setGame'
    | 'ready'
    | 'bridge'
    | 'boardBusy'
    | 'openLeaderboard'
    | 'closeScreen'
    | 'shopList'
    | 'shopScroll'
    | 'sound'
    | 'score'
    | 'fullScore'
    | 'buyAmount'
    | 'setBuyAmount'
> & { embedded?: boolean }

export function ShopScreen({
    game,
    setGame,
    ready,
    bridge,
    boardBusy,
    openLeaderboard,
    closeScreen,
    shopList,
    shopScroll,
    sound,
    score,
    fullScore,
    buyAmount: amount,
    setBuyAmount: setAmount,
    embedded = false,
}: Props) {
    const showAdvanced =
        catsValue(game.total).gte(100) ||
        game.cat > 0 ||
        (game.prestige ?? 0) > 0
    const counts = generatorCounts(game)
    const rates = generatorRates(game)
    const multiplier = incomeMultiplier(game)
    const firstHidden = generators.findIndex(
        (_, index) => !generatorRevealed(game, index)
    )
    return (
        <>
            <div
                className="shop-scroll"
                role="region"
                aria-label="Shop"
                tabIndex={0}
                ref={embedded ? undefined : shopList}
                onScroll={(event) => {
                    shopScroll.current = event.currentTarget.scrollTop
                }}
            >
                <header className="shop-header">
                    {embedded ? (
                        <h2>Store</h2>
                    ) : (
                        <button
                            className="icon close"
                            aria-label="Close shop"
                            onClick={closeScreen}
                        >
                            <img src={`${imageAssets}close.png`} alt="" />
                        </button>
                    )}
                </header>
                {bridge && bridge.leaderboards.type !== 'not_available' && (
                    <button
                        className="bridge-leaderboard bridge-leaderboard--shop"
                        disabled={boardBusy}
                        onClick={() => void openLeaderboard()}
                    >
                        Leaderboard
                    </button>
                )}
                {showAdvanced && (
                    <section className="generators" aria-label="Cat generators">
                        <h2>Cat Generators</h2>
                        <div
                            className="generator-amounts"
                            role="radiogroup"
                            aria-label="Buy amount"
                        >
                            {buyAmounts.map((option) => (
                                <button
                                    key={option}
                                    role="radio"
                                    aria-checked={amount === option}
                                    onClick={() => setAmount(option)}
                                >
                                    {option === 'max' ? 'Max' : `×${option}`}
                                </button>
                            ))}
                        </div>
                        <ul>
                            {generators.map((generator, index) => {
                                if (!generatorRevealed(game, index))
                                    return index === firstHidden ? (
                                        <li
                                            key={index}
                                            className="generator generator--hidden"
                                        >
                                            ??? · unlocks at{' '}
                                            {formatCats(generator.cost / 2)}{' '}
                                            total Cats
                                        </li>
                                    ) : null
                                const owned = counts[index]
                                const bulk = generatorBulk(game, index, amount)
                                const milestone = nextGeneratorMilestone(owned)
                                return (
                                    <li key={index} className="generator">
                                        <div className="generator-info">
                                            <strong>
                                                {generator.name}{' '}
                                                <span className="generator-owned">
                                                    {owned}
                                                </span>
                                            </strong>
                                            <small>
                                                {formatCats(
                                                    generator.rate *
                                                        generatorMultiplier(
                                                            owned
                                                        )
                                                )}{' '}
                                                Cats/s each ·{' '}
                                                {formatCats(
                                                    rates[index] * multiplier
                                                )}{' '}
                                                Cats/s total
                                            </small>
                                            {milestone && (
                                                <small>
                                                    Production ×2 at {milestone}{' '}
                                                    owned
                                                </small>
                                            )}
                                        </div>
                                        <button
                                            disabled={
                                                !ready ||
                                                catsValue(game.cats).lt(
                                                    bulk.price
                                                )
                                            }
                                            title={`${wholeCats.format(bulk.price)} Cats`}
                                            onClick={() => {
                                                setGame((state) =>
                                                    buyGenerator(
                                                        state,
                                                        index,
                                                        amount
                                                    )
                                                )
                                                sound('Buy1')
                                            }}
                                        >
                                            Buy {bulk.count}
                                            <br />
                                            {formatCats(bulk.price)} Cats
                                        </button>
                                    </li>
                                )
                            })}
                        </ul>
                    </section>
                )}
                {!showAdvanced && (
                    <p>
                        Earn 100 Cats in total to reveal more upgrades and
                        generators.
                    </p>
                )}
                <h2 className="upgrades-heading">Upgrades</h2>
                <div className="items">
                    {showAdvanced && (
                        <section className="shop-item" aria-label="Cat Treats">
                            <div>Cat Treats</div>
                            <p className="upgrade-preview">
                                Rank {game.incomeRank ?? 0}/{maxIncomeRank} ·
                                +10% Cats income per rank
                            </p>
                            <button
                                disabled={
                                    (game.incomeRank ?? 0) >= maxIncomeRank ||
                                    catsValue(game.cats).lt(
                                        incomeUpgradeCost(game)
                                    )
                                }
                                onClick={() => {
                                    setGame(buyIncomeUpgrade)
                                    sound('Buy1')
                                }}
                            >
                                {(game.incomeRank ?? 0) >= maxIncomeRank
                                    ? 'Maxed out'
                                    : `Upgrade · ${formatCats(incomeUpgradeCost(game))} Cats`}
                            </button>
                        </section>
                    )}
                    {shops.map(([label, buy], item) => {
                        if (
                            !showAdvanced &&
                            item !== 0 &&
                            item !== clickUpgradeItem
                        )
                            return null
                        const price = shopPrice(game, item)
                        const maxed = isMaxed(game, item)
                        const preview = maxed
                            ? game
                            : purchase({ ...game, cats: String(price) }, item)
                        return (
                            <div
                                key={item}
                                className={`shop-item shop-item--${item}`}
                            >
                                <div
                                    title={
                                        maxed
                                            ? undefined
                                            : `${wholeCats.format(price)} Cats`
                                    }
                                >
                                    {label}:{' '}
                                    {maxed
                                        ? 'Maxed out'
                                        : `${formatCats(price)} Cats`}
                                </div>
                                {!maxed && (
                                    <p className="upgrade-preview">
                                        {item === catUpgradeItem && (
                                            <>
                                                Cat {game.cat + 1} →{' '}
                                                {preview.cat + 1} ·{' '}
                                            </>
                                        )}
                                        {(item === catUpgradeItem ||
                                            preview.click !== game.click) && (
                                            <>
                                                {formatCats(game.click)} →{' '}
                                                {formatCats(preview.click)}{' '}
                                                Cats/click
                                            </>
                                        )}
                                        {item === catUpgradeItem && ' · '}
                                        {(item === catUpgradeItem ||
                                            preview.rate !== game.rate ||
                                            item === 5) && (
                                            <>
                                                {formatCats(game.rate)} →{' '}
                                                {formatCats(preview.rate)}{' '}
                                                Cats/s
                                            </>
                                        )}
                                    </p>
                                )}
                                <button
                                    disabled={
                                        !ready ||
                                        maxed ||
                                        catsValue(game.cats).lt(price)
                                    }
                                    onClick={() => {
                                        setGame((state) =>
                                            purchase(state, item)
                                        )
                                        sound(`Buy${Math.floor(item / 2) + 1}`)
                                    }}
                                >
                                    {maxed ? 'Maxed out' : buy}
                                </button>
                            </div>
                        )
                    })}
                </div>
            </div>
            <div className="shop-score" title={fullScore}>
                {score}
            </div>
        </>
    )
}
