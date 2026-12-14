'use client';

import { useEffect, useState } from 'react';

type Game = { points: number; total: number; gloves: number; helpers: number };
type Upgrade = { id: 'gloves' | 'helpers'; icon: string; title: string; description: string; base: number; growth: number };


const empty: Game = { points: 0, total: 0, gloves: 0, helpers: 0 };
const storageKey = 'miau-mania-v1';
const format = new Intl.NumberFormat('de-DE');
const upgrades: Upgrade[] = [
  { id: 'gloves', icon: '🧤', title: 'Kuschelhandschuh', description: '+1 Punkt pro Klick', base: 15, growth: 1.6 },
  { id: 'helpers', icon: '🐾', title: 'Schnurr-Assistent', description: '+1 Punkt pro Sekunde', base: 50, growth: 1.7 },
];
const achievements: { id: string; title: string; goal: string; stat: keyof Pick<Game, 'total' | 'gloves' | 'helpers'>; target: number }[] = [
  { id: 'first-point', title: 'Erstes Schnurren', goal: 'Sammle deinen ersten Schnurrpunkt.', stat: 'total', target: 1 },
  { id: 'hundred', title: 'Lieblingsmensch', goal: 'Sammle insgesamt 100 Schnurrpunkte.', stat: 'total', target: 100 },
  { id: 'thousand', title: 'Schnurrmeister', goal: 'Sammle insgesamt 1.000 Schnurrpunkte.', stat: 'total', target: 1000 },
  { id: 'first-glove', title: 'Samtpfoten-Profi', goal: 'Kaufe einen Kuschelhandschuh.', stat: 'gloves', target: 1 },
  { id: 'first-helper', title: 'Verstärkung', goal: 'Stelle einen Schnurr-Assistenten ein.', stat: 'helpers', target: 1 },
  { id: 'five-helpers', title: 'Katzen-Crew', goal: 'Stelle fünf Schnurr-Assistenten ein.', stat: 'helpers', target: 5 },
];
const cost = (upgrade: Upgrade, level: number) => Math.ceil(upgrade.base * upgrade.growth ** level);
const earn = (state: Game, amount: number) => ({ ...state, points: state.points + amount, total: state.total + amount });

export default function Home() {
  const [game, setGame] = useState(empty);
  const [ready, setReady] = useState(false);


  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      if (saved && (Object.keys(empty) as (keyof Game)[]).every(key => Number.isSafeInteger(saved[key]) && saved[key] >= 0)) {
        setGame(saved);
      }
    } catch { /* A missing or invalid save starts a new game. */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(storageKey, JSON.stringify(game)); } catch { /* Storage may be disabled. */ }
  }, [game, ready]);

  useEffect(() => {
    if (!ready || !game.helpers) return;
    const timer = setInterval(() => setGame(state => earn(state, state.helpers)), 1000);
    return () => clearInterval(timer);
  }, [ready, game.helpers]);

  function buy(upgrade: Upgrade) {
    setGame(state => {
      const price = cost(upgrade, state[upgrade.id]);
      if (state.points < price) return state;
      return { ...state, points: state.points - price, [upgrade.id]: state[upgrade.id] + 1 };
    });
  }


  const unlocked = achievements.filter(({ stat, target }) => game[stat] >= target).length;

  return (
    <main>
      <header>
        <span className="eyebrow">✦ DAS KLEINE KATZEN-CAFÉ</span>
        <h1>Cat <em>Clicker</em></h1>
        <p>Streichle Mochi, sammle Schnurrpunkte und verwöhne deine Katze.</p>
      </header>
      <div className="grid">
        <section className="card play" aria-labelledby="points-title">
          <h2 id="points-title" className="eyebrow">SCHNURRPUNKTE</h2>
          <div className="score">{format.format(game.points)}</div>
          <div className="stats"><span>+{game.gloves + 1} / Klick</span><span>+{game.helpers} / Sek.</span></div>
          <button className="cat" onClick={() => setGame(state => earn(state, state.gloves + 1))} disabled={!ready} aria-label="Mochi streicheln">
            <svg viewBox="0 0 200 160" aria-hidden="true">
              <path d="M46 77 34 18q0-9 8-5l48 34q10-2 20 0l48-34q8-4 8 5l-12 59q16 17 16 34c0 24-29 41-70 41s-70-17-70-41q0-17 16-34Z" fill="#fac489" stroke="#542f35" strokeWidth="5" strokeLinejoin="round"/>
              <path d="m47 29 28 22-22 13Zm106 0-28 22 22 13Z" fill="#e98388"/>
              <path d="M66 97q8-10 16 0m36 0q8-10 16 0m-47 18q7 8 13 0 6 8 13 0" fill="none" stroke="#542f35" strokeWidth="4" strokeLinecap="round"/>
              <path d="M95 108q5-5 10 0l-5 5Z" fill="#542f35"/>
              <ellipse cx="59" cy="111" rx="10" ry="5" fill="#e98388"/><ellipse cx="141" cy="111" rx="10" ry="5" fill="#e98388"/>
            </svg>
          </button>
          <p className="hint">Mochi streicheln</p>
        </section>
        <div className="side">
          <section className="card" aria-labelledby="shop-title">
            <h2 id="shop-title">Katzenladen</h2>
            {upgrades.map(upgrade => {
              const price = cost(upgrade, game[upgrade.id]);
              return <button key={upgrade.id} className="upgrade" disabled={!ready || game.points < price} onClick={() => buy(upgrade)}>
                <span className="icon" aria-hidden="true">{upgrade.icon}</span>
                <span><strong>{upgrade.title}</strong><small>{upgrade.description} · Stufe {game[upgrade.id]}</small></span>
                <b>{format.format(price)} P.</b>
              </button>;
            })}
          </section>
          <section className="card" aria-labelledby="progress-title">
            <h2 id="progress-title">Dein Fortschritt</h2>
            <p>Insgesamt gesammelt: <strong>{format.format(game.total)}</strong></p>
          </section>
        </div>
      </div>
      <section className="card achievements" aria-labelledby="achievements-title">
        <h2 id="achievements-title">🏅 Erfolge</h2>
        <p role="status">{unlocked} von {achievements.length} freigeschaltet</p>
        <ul className="achievement-list">
          {achievements.map(({ id, title, goal, stat, target }) => {
            const progress = Math.min(game[stat], target);
            const complete = progress === target;
            return <li key={id} className={complete ? 'unlocked' : undefined}>
              <strong>{title}</strong>
              <small>{goal}</small>
              <span>{complete ? '✓ Freigeschaltet' : `${format.format(progress)} / ${format.format(target)}`}</span>
            </li>;
          })}
        </ul>
      </section>
      <footer>Dein Spielstand bleibt in diesem Browser.</footer>
    </main>
  );
}
