import {
    useEffect,
    useRef,
    useState,
    type Dispatch,
    type SetStateAction,
} from 'react'
import type { Save } from './game-model'
import {
    acts,
    biteZoneStart,
    castDuration,
    checkCue,
    cues,
    emptySideProgress,
    fish,
    postcards,
    reelIn,
    type Cue,
    type SideProgress,
} from './side-worlds'

type Props = { game: Save; setGame: Dispatch<SetStateAction<Save>> }

function saveProgress(
    setGame: Props['setGame'],
    update: (progress: SideProgress) => SideProgress
) {
    setGame((game) => {
        const before = game.sideProgress ?? emptySideProgress
        const sideProgress = update(before)
        return sideProgress === before ? game : { ...game, sideProgress }
    })
}

const routes = [
    {
        label: 'Take the chimney shortcut',
        detail: 'Warm air rises beside a narrow ledge. A postcard peeks out from behind a brick.',
        action: 'Cross the ledge',
    },
    {
        label: 'Follow the rustling leaves',
        detail: 'Moonlight spills through the roof of a greenhouse. Something glints beneath the vines.',
        action: 'Peek beneath the leaves',
    },
    {
        label: 'Follow the distant bell',
        detail: 'A bell rings above an old stairway. Someone has tucked a postcard into the railing.',
        action: 'Climb the stairs',
    },
] as const

export function RooftopWorld({ game, setGame }: Props) {
    const [route, setRoute] = useState<number | null>(null)
    const [feedback, setFeedback] = useState('')
    const collected = game.sideProgress?.postcards ?? []
    const destination = route === null ? null : routes[route]

    function finish(index: number) {
        saveProgress(setGame, (p) =>
            p.postcards.includes(index)
                ? p
                : { ...p, postcards: [...p.postcards, index] }
        )
        setFeedback(`Postcard found: ${postcards[index]}.`)
        setRoute(null)
    }

    return (
        <section className="side-world">
            <p>
                Explore the rooftops and bring home three postcards to unlock
                the Rooftop lantern.
            </p>
            <ul>
                {postcards.map((name, index) => (
                    <li key={name}>
                        {collected.includes(index)
                            ? name
                            : 'Undiscovered postcard'}
                    </li>
                ))}
            </ul>
            {destination && route !== null ? (
                <>
                    <p>{destination.detail}</p>
                    <div className="room-options">
                        <button onClick={() => finish(route)}>
                            {destination.action}
                        </button>
                        <button onClick={() => setRoute(null)}>
                            Head home safely
                        </button>
                    </div>
                </>
            ) : (
                <div className="room-options">
                    {routes.map((item, index) => (
                        <button
                            key={item.label}
                            disabled={collected.includes(index)}
                            onClick={() => {
                                setFeedback('')
                                setRoute(index)
                            }}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            )}
            <p role="status">{feedback}</p>
        </section>
    )
}

export function PierWorld({ game, setGame }: Props) {
    const index = game.sideProgress?.fish ?? 0
    const [castAt, setCastAt] = useState<number | null>(null)
    const activeCast = useRef<number | null>(null)
    const meter = useRef<HTMLProgressElement>(null)
    const [feedback, setFeedback] = useState('')

    useEffect(() => {
        if (castAt === null) return
        let frame: number
        const tick = (now: number) => {
            if (activeCast.current !== castAt) return
            const elapsed = now - castAt
            if (elapsed > castDuration(index) || document.hidden) {
                activeCast.current = null
                setCastAt(null)
                setFeedback('The fish slipped away. Cast again!')
                return
            }
            if (meter.current)
                meter.current.value = (elapsed / castDuration(index)) * 100
            frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(frame)
    }, [castAt, index])

    function handleFishing() {
        if (index >= fish.length) return
        const now = performance.now()
        const started = activeCast.current
        if (started === null) {
            if (meter.current) meter.current.value = 0
            activeCast.current = now
            setCastAt(now)
            setFeedback('Watch the float!')
            return
        }
        activeCast.current = null
        setCastAt(null)
        if (!reelIn(index, now - started)) {
            setFeedback('Missed the bite. Cast again!')
            return
        }
        saveProgress(setGame, (p) =>
            p.fish === index ? { ...p, fish: index + 1 } : p
        )
        setFeedback(`Caught: ${fish[index]}!`)
    }

    return (
        <section className="side-world">
            <p>
                Cast, then reel in once the float reaches the marked zone. Catch
                all three fish to unlock the Aquarium.
            </p>
            <ul>
                {fish.map((name, i) => (
                    <li key={name}>{i < index ? name : 'Uncaught fish'}</li>
                ))}
            </ul>
            {index < fish.length && (
                <>
                    <div
                        className="pier-meter"
                        style={{
                            gridTemplateColumns: `${biteZoneStart}fr ${100 - biteZoneStart}fr`,
                        }}
                    >
                        <progress
                            ref={meter}
                            max={100}
                            value={castAt === null ? 0 : undefined}
                            aria-label="Bite timing"
                        />
                        <span aria-hidden="true" />
                    </div>
                    <div className="room-options">
                        <button onClick={handleFishing}>
                            {castAt === null ? 'Cast line' : 'Reel in'}
                        </button>
                    </div>
                </>
            )}
            <p role="status">{feedback}</p>
        </section>
    )
}

export function TheatreWorld({ game, setGame }: Props) {
    const act = game.sideProgress?.acts ?? 0
    const [step, setStep] = useState<number | null>(null)
    const [feedback, setFeedback] = useState('')
    const sequence = acts[act]

    function perform(cue: Cue) {
        if (step === null) return
        const result = checkCue(act, step, cue)
        if (result === 'continue') return setStep(step + 1)
        setStep(null)
        if (result === 'miss')
            return setFeedback('Not quite. Study the cues and try again.')
        saveProgress(setGame, (p) =>
            p.acts === act ? { ...p, acts: act + 1 } : p
        )
        setFeedback('Bravo! Act complete.')
    }

    return (
        <section className="side-world">
            <p>
                Memorize the cues, then repeat them in order. Finish all three
                acts to unlock the Stage bow.
            </p>
            <p>
                Acts complete: {act} / {acts.length}
            </p>
            {sequence &&
                (step === null ? (
                    <>
                        <p>{sequence.join(' → ')}</p>
                        <div className="room-options">
                            <button
                                onClick={() => {
                                    setStep(0)
                                    setFeedback('')
                                }}
                            >
                                Hide cues and perform
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        <p role="status">
                            Cue {step + 1} of {sequence.length}
                        </p>
                        <div className="room-options">
                            {cues.map((cue) => (
                                <button key={cue} onClick={() => perform(cue)}>
                                    {cue}
                                </button>
                            ))}
                        </div>
                    </>
                ))}
            <p role="status">{feedback}</p>
        </section>
    )
}
