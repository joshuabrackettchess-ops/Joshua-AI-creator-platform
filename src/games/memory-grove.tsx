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
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  useEffect(() => {
    const next = deal();
    cardsRef.current = next;
    setCards(next);
    setPicked([]);
    setMoves(0);
    setLock(false);
    onScore(0);
  }, [resetKey, onScore]);

  const hidden = !playing;

  const scoreFor = (nextMoves: number, matched: number) =>
    Math.max(0, matched * 50 - nextMoves * 4);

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
      const score = scoreFor(nextMoves, matchedPairs);
      onScore(score);
      if (matchedPairs === ICONS.length) {
        sfx.win();
        onGameOver(score);
      }
      setPicked([]);
      setLock(false);
      if (match) sfx.pickup();
    }, difficulty === "hard" ? 480 : 650);
  };

  const label = useMemo(() => `Moves ${moves}`, [moves]);

  return (
    <div className="dom-game">
      <p className="muted">{label}</p>
      <div className="memory-grid">
        {cards.map((card) => {
          const show = !hidden && (card.open || card.matched);
          return (
            <button
              key={card.id}
              type="button"
              className={`tile${show ? " flipped" : ""}${card.matched ? " matched" : ""}`}
              onClick={() => flip(card.id)}
              aria-label={show ? card.icon : "Hidden lantern"}
            >
              {show ? card.icon : "✦"}
            </button>
          );
        })}
      </div>
    </div>
  );
}
