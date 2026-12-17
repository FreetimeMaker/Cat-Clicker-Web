import type { useCatClicker } from './use-cat-clicker'
import {
    imageAssets,
    shops,
    isMaxed,
    shopPrice,
    purchase,
    formatCats,
    wholeCats,
    catUpgradeItem,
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
>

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
}: Props) {
    return (
        <>
            <div
                className="shop-scroll"
                role="region"
                aria-label="Shop"
                tabIndex={0}
                ref={shopList}
                onScroll={(event) => {
                    shopScroll.current = event.currentTarget.scrollTop
                }}
            >
                <header className="shop-header">
                    <button
                        className="icon close"
                        aria-label="Close shop"
                        onClick={closeScreen}
                    >
                        <img src={`${imageAssets}close.png`} alt="" />
                    </button>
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
                <div className="items">
                    {shops.map(([label, buy], item) => {
                        const price = shopPrice(game, item)
                        const maxed = isMaxed(game, item)
                        const preview = maxed
                            ? game
                            : purchase({ ...game, cats: price }, item)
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
                                        !ready || maxed || game.cats < price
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
