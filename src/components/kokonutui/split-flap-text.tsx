"use client";

/**
 * @author: @dorianbaffier
 * @description: Split Flap Text
 * @version: 1.0.0
 * @date: 2026-10-22
 * @license: MIT
 * Fatt Pundit: restyled to brand tokens (ink tiles, sand letters, gold edge).
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type CSSProperties,
  type Ref,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { isPaused } from "@/lib/motion-tokens";

/** The order the flaps are printed in. A tile can only flip forward. */
const CHARSET = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.-/&!?";
/** Fatt Pundit: with `maxFlips`, tiles clatter through these only, then land on their letter,
 * so no real word can show up mid-flight (the T of FATT used to pass R and S). */
const NOISE = "0123456789:-/&?";
/** One flap falling, in ms. Quick, so long trips round the drum still feel brisk. */
const FLIP = 56;
/** Tiles start a beat apart, left to right. */
const STAGGER = 40;

export interface SplitFlapTextProps {
  /** Show this text. Leave out to cycle through `words`. */
  text?: string;
  /** Lines to cycle through when `text` isn't set. */
  words?: string[];
  /** Time each word stays up, in ms. */
  interval?: number;
  /** Tiles always shown, so the board doesn't change width. Defaults to the longest word. */
  length?: number;
  className?: string;
  /** Classes for each tile, to recolor the board. */
  tileClassName?: string;
  /** Fatt Pundit: called once every tile shows the current text. */
  onSettled?: () => void;
  /** Fatt Pundit: cap each tile's trip round the drum, so a change reads as a crisp clatter, not a long spin. */
  maxFlips?: number;
  /** Fatt Pundit: centre shorter words on the board instead of starting them at the left. */
  align?: "start" | "center";
}

const clean = (value: string) =>
  [...value.toUpperCase()].map((c) => (CHARSET.includes(c) ? c : " ")).join("");

function Half({
  char,
  half,
  className,
  ref,
  style,
}: {
  char: string;
  half: "top" | "bottom";
  className?: string;
  ref?: Ref<HTMLSpanElement>;
  style?: CSSProperties;
}) {
  return (
    <span
      className={cn(
        "backface-hidden absolute inset-x-0 h-1/2 overflow-hidden bg-inherit",
        half === "top"
          ? "top-0 rounded-t-[0.12em]"
          : "bottom-0 rounded-b-[0.12em]",
        className
      )}
      ref={ref}
      style={style}
    >
      <span
        className={cn(
          "absolute inset-x-0 flex h-[200%] items-center justify-center",
          half === "top" ? "top-0" : "bottom-0"
        )}
      >
        {char}
      </span>
    </span>
  );
}

interface Flip {
  id: number;
  from: string;
  to: string;
}

function Tile({
  target,
  delay,
  reduceMotion,
  className,
  onSettle,
  maxFlips,
}: {
  target: string;
  delay: number;
  reduceMotion: boolean;
  className?: string;
  onSettle?: (target: string) => void;
  maxFlips?: number;
}) {
  const settleRef = useRef(onSettle);
  settleRef.current = onSettle;
  const [shown, setShown] = useState(target);
  const [flip, setFlip] = useState<Flip | null>(null);
  const shownRef = useRef(target);
  const topRef = useRef<HTMLSpanElement>(null);
  const bottomRef = useRef<HTMLSpanElement>(null);
  const shadeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (reduceMotion) {
      shownRef.current = target;
      setShown(target);
      settleRef.current?.(target);
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    let id = 0;
    // The flaps still to fall, in order, ending on the target.
    const path: string[] = [];
    if (shownRef.current !== target) {
      if (maxFlips !== undefined) {
        const k = Math.max(2, Math.min(maxFlips, 8));
        const seed = CHARSET.indexOf(target) + Math.round(delay / STAGGER);
        for (let i = 0; i < k; i++) path.push(NOISE[(seed * 5 + i * 3) % NOISE.length]);
        if (target === " ") path.length = 1;
      } else {
        // Step through the drum one flap at a time until the target is up.
        let c = shownRef.current;
        while (c !== target) {
          c = CHARSET[(CHARSET.indexOf(c) + 1) % CHARSET.length];
          path.push(c);
        }
      }
      if (path[path.length - 1] !== target) path.push(target);
    }
    const step = () => {
      const from = shownRef.current;
      const to = path.shift();
      if (to === undefined) {
        setFlip(null);
        settleRef.current?.(target);
        return;
      }
      id += 1;
      setFlip({ id, from, to });
      timer = setTimeout(() => {
        shownRef.current = to;
        setShown(to);
        step();
      }, FLIP);
    };
    timer = setTimeout(step, delay);
    return () => clearTimeout(timer);
  }, [target, delay, reduceMotion, maxFlips]);

  // The top flap falls on its hinge, the bottom of the next letter lands,
  // and the lower half darkens for a moment under the falling flap.
  useLayoutEffect(() => {
    if (!flip) {
      return;
    }
    const half = FLIP / 2;
    topRef.current?.animate(
      [{ transform: "rotateX(0deg)" }, { transform: "rotateX(-90deg)" }],
      {
        duration: half,
        easing: "cubic-bezier(0.5, 0, 0.9, 0.6)",
        fill: "forwards",
      }
    );
    bottomRef.current?.animate(
      [{ transform: "rotateX(90deg)" }, { transform: "rotateX(0deg)" }],
      {
        duration: half,
        delay: half,
        easing: "cubic-bezier(0.2, 0.6, 0.3, 1)",
        fill: "both",
      }
    );
    shadeRef.current?.animate(
      [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }],
      {
        duration: FLIP,
        easing: "linear",
      }
    );
  }, [flip]);

  const front = flip ? flip.to : shown;
  const back = flip ? flip.from : shown;
  // Fatt Pundit: a resting blank flap is not drawn, so short words never show a row of empty tiles.
  const blank = !flip && shown === " ";

  return (
    <span
      aria-hidden="true"
      style={blank ? { visibility: "hidden" } : undefined}
      className={cn(
        "relative inline-block h-[1.15em] w-[0.72em] rounded-[0.08em] bg-ink text-sand shadow-[inset_0_0_0_1px_rgb(203_160_82/0.25)] [perspective:5em]",
        className
      )}
    >
      {/* Still halves: the next letter's top, the old letter's bottom. */}
      <Half char={front} half="top" />
      <Half char={back} half="bottom" />
      <span
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 rounded-b-[0.12em] bg-black/50 opacity-0"
        ref={shadeRef}
      />
      {flip && (
        <>
          <Half
            char={flip.from}
            half="top"
            key={`t-${flip.id}`}
            ref={topRef}
            style={{ transformOrigin: "50% 100%" }}
          />
          <Half
            char={flip.to}
            half="bottom"
            key={`b-${flip.id}`}
            ref={bottomRef}
            style={{ transformOrigin: "50% 0%", transform: "rotateX(90deg)" }}
          />
        </>
      )}
      {/* The hinge. */}
      <span data-hinge className="pointer-events-none absolute inset-x-0 top-1/2 h-[0.04em] -translate-y-1/2 bg-black/70" />
    </span>
  );
}

/**
 * Departure-board lettering. Each tile flips through its drum only as far
 * as its new letter, the tiles start a beat apart, and the flaps fall on a
 * real hinge with the half below darkening under them.
 */
export default function SplitFlapText({
  text,
  words = ["NOW BOARDING", "GATE 12", "ON TIME", "LAST CALL"],
  interval = 3800,
  length,
  className,
  tileClassName,
  onSettled,
  maxFlips,
  align = "start",
}: SplitFlapTextProps) {
  const [index, setIndex] = useState(0);
  const settled = useRef(new Set<number>());
  const settledFor = useRef('');
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(query.matches);
    const onChange = () => setReduceMotion(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (text !== undefined || words.length < 2) {
      return;
    }
    const id = window.setInterval(
      () => {
        // WCAG 2.2.2: no auto-advance under Pause motion or reduced motion.
        if (isPaused() || reduceMotion) return;
        setIndex((i) => (i + 1) % words.length);
      },
      interval
    );
    return () => window.clearInterval(id);
  }, [text, words.length, interval, reduceMotion]);

  const value = clean(text ?? words[index] ?? "");
  const size =
    length ??
    Math.max(
      value.length,
      ...(text === undefined ? words.map((w) => w.length) : [0])
    );
  const padded = align === "center" ? value.padStart(value.length + Math.floor((size - value.length) / 2), " ").padEnd(size, " ") : value.padEnd(size, " ");
  if (settledFor.current !== padded) {
    // Tiles whose letter doesn't change won't flip (or report), so count them as settled now.
    const prev = settledFor.current;
    settled.current = new Set([...padded].flatMap((c, i) => (prev[i] === c && settled.current.has(i) ? [i] : [])));
    settledFor.current = padded;
  }
  const settle = (i: number, target: string) => {
    if (padded[i] !== target || settled.current.has(i)) return;
    settled.current.add(i);
    if (settled.current.size === padded.length) onSettledRef.current?.();
  };

  return (
    <span
      className={cn(
        "inline-flex gap-[0.08em] font-bold text-3xl tabular-nums leading-none sm:text-5xl",
        className
      )}
    >
      {/* Only announce text the app sets; a board cycling on its own would
          talk over the reader every few seconds. */}
      <span
        aria-live={text === undefined ? "off" : "polite"}
        className="sr-only"
      >
        {value}
      </span>
      {[...padded].map((char, i) => (
        <Tile
          className={tileClassName}
          delay={i * STAGGER}
          key={i.toString()}
          maxFlips={maxFlips}
          onSettle={(t) => settle(i, t)}
          reduceMotion={reduceMotion}
          target={char}
        />
      ))}
    </span>
  );
}
