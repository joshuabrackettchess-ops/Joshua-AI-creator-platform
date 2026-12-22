"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PlayProps } from "@/games/types";
import { sfx } from "@/lib/audio";

const ICONS = ["🏮", "🌙", "⭐", "🍃", "🔔", "🪶", "🌸", "🕯️"];

type Card = { id: number; icon: string; open: boolean; matched: boolean };

function placeholderDeck(): Card[] {
  return [...ICONS, ...ICONS].map((icon, id) => ({
    id,
    icon,
    open: false,
    matched: false,
  }));
}

function deal(): Card[] {
  const pair = [...ICONS, ...ICONS]
    .map((icon, index) => ({ icon, sort: Math.random(), index }))
    .sort((a, b) => a.sort - b.sort);
  return pair.map((item, id) => ({
    id,
    icon: item.icon,
    open: false,
    matched: false,
  }));
}

export function MemoryGrove({ playing, resetKey, difficulty, onScore, onGameOver }: PlayProps) {
  const [cards, setCards] = useState<Card[]>(() => placeholderDeck());
  const [picked, setPicked] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [lock, setLock] = useState(false);
  const [round, setRound] = useState(1);
  const [burst, setBurst] = useState<number | null>(null);
  const cardsRef = useRef(cards);
  cardsRef.current = cards;
  const roundRef = useRef(1);
  const scoreRef = useRef(0);

  useEffect(() => {
    const next = deal();
    cardsRef.current = next;
    setCards(next);
    setPicked([]);
    setMoves(0);
    setLock(false);
    setRound(1);
    roundRef.current = 1;
    scoreRef.current = 0;
    setBurst(null);
    onScore(0);
  }, [resetKey, onScore]);

  const hidden = !playing;
  const rounds = difficulty === "easy" ? 2 : 3;

  const scoreFor = (nextMoves: number, matched: number, currentRound: number) =>
    Math.max(0, matched * 50 * currentRound - nextMoves * 4);

  const flip = (id: number) => {
    if (!playing || lock) return;
    const currentCards = cardsRef.current;
    const card = currentCards[id];
    if (!card || card.open || card.matched) return;
    const nextCards = currentCards.map((item) =>
      item.id === id ? { ...item, open: true } : item,
    );
    const nextPicked = [...picked, id];
    cardsRef.current = nextCards;
    setCards(nextCards);
    setPicked(nextPicked);
    sfx.tap();
    if (nextPicked.length < 2) return;
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    setLock(true);
    const [a, b] = nextPicked;
    const match = nextCards[a].icon === nextCards[b].icon;
    const hideAfter = Math.max(280, (difficulty === "hard" ? 480 : 650) - (roundRef.current - 1) * 80);
    window.setTimeout(() => {
      const updated = cardsRef.current.map((item) => {
        if (item.id !== a && item.id !== b) return item;
        return match
          ? { ...item, matched: true, open: true }
          : { ...item, open: false };
      });
      cardsRef.current = updated;
      setCards(updated);
      const matchedPairs = updated.filter((item) => item.matched).length / 2;
      scoreRef.current = Math.max(0, scoreFor(nextMoves, matchedPairs, roundRef.current) + (roundRef.current - 1) * 200);
      onScore(scoreRef.current);
      if (match) {
        sfx.pickup();
        setBurst(a);
        window.setTimeout(() => setBurst(null), 280);
      }
      if (matchedPairs === ICONS.length) {
        if (roundRef.current >= rounds) {
          sfx.win();
          onGameOver(scoreRef.current);
        } else {
          sfx.clear();
          const nextRound = roundRef.current + 1;
          roundRef.current = nextRound;
          setRound(nextRound);
          const dealt = deal();
          cardsRef.current = dealt;
          setCards(dealt);
          setMoves(0);
        }
      }
      setPicked([]);
      setLock(false);
    }, hideAfter);
  };

  const label = useMemo(() => `Round ${round}/${rounds} · Moves ${moves}`, [round, rounds, moves]);

  return (
    <div className="dom-game grove-board">
      <p className="board-hud">{label}</p>
      <div className="memory-grid">
        {cards.map((card) => {
          const show = !hidden && (card.open || card.matched);
          return (
            <button
              key={card.id}
              type="button"
              className={`tile${show ? " flipped" : ""}${card.matched ? " matched" : ""}${burst === card.id ? " pop" : ""}`}
              onClick={() => flip(card.id)}
              aria-label={show ? card.icon : "Hidden lantern"}
            >
              <span className="tile-face">{show ? card.icon : "🏮"}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
