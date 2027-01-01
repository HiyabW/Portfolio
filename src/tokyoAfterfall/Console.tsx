import React, { useLayoutEffect, useRef, useState } from "react";
import consoleSrc from "./art/console.webp";
import type { PadButton } from "./useGamepad.ts";

// Places on the console picture, in its own pixels.
const W = 2529;
const H = 1078;
const SCREEN = { x: 407, y: 47, w: 1716, h: 991 };
/** The game is laid out at this width and then scaled to the picture, so it never reflows. */
const LAYOUT = 800;

type Key = PadButton | "stick" | "minus" | "home";
const KEYS: { id: Key; label: string; x: number; y: number; w: number; h: number; square?: boolean }[] = [
    { id: "minus", label: "Minus: accessibility settings", x: 285, y: 115, w: 96, h: 60, square: true },
    { id: "stick", label: "Left stick: move", x: 193, y: 285, w: 166, h: 166 },
    { id: "up", label: "Up", x: 193, y: 489, w: 80, h: 80 },
    { id: "left", label: "Left", x: 115, y: 567, w: 80, h: 80 },
    { id: "right", label: "Right", x: 273, y: 567, w: 80, h: 80 },
    { id: "down", label: "Down", x: 193, y: 647, w: 80, h: 80 },
    { id: "start", label: "Plus: pause", x: 2242, y: 135, w: 84, h: 84, square: true },
    { id: "x", label: "X: sword", x: 2330, y: 229, w: 80, h: 80 },
    { id: "y", label: "Y: reset to defaults", x: 2250, y: 307, w: 80, h: 80 },
    { id: "a", label: "A: jump or select", x: 2408, y: 307, w: 80, h: 80 },
    { id: "b", label: "B: back", x: 2330, y: 387, w: 80, h: 80 },
    { id: "home", label: "Home: pause", x: 2276, y: 810, w: 88, h: 88 },
];

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

/** Which console button a keyboard key stands for, so the button on screen moves too. */
export function keyFor(key: string): Key | null {
    const k = key.toLowerCase();
    const map: Record<string, Key> = {
        arrowleft: "left", a: "left", arrowright: "right", d: "right", arrowup: "up", w: "up", arrowdown: "down",
        " ": "a", enter: "a", x: "x", j: "x", r: "y", escape: "b", backspace: "b", p: "start",
    };
    return map[k] ?? null;
}

/** Shows a console button as pressed. Done on the element, to leave the game's own rendering alone. */
export function light(stage: HTMLElement | null, key: Key | null, on: boolean) {
    if (key) stage?.querySelector(`[data-key="${key}"]`)?.classList.toggle("is-down", on);
}

export type ConsoleProps = {
    wanted: boolean;
    embedded: boolean;
    stage: React.RefObject<HTMLDivElement | null>;
    onPress: (b: PadButton | "minus" | "home") => void;
    onHold: (left: boolean, right: boolean) => void;
    /** Says whether the Switch is showing, and whether it could. */
    onFrame: (framed: boolean, fits: boolean) => void;
    children: React.ReactNode;
};

/** The Switch around the game. Where there is no room for it, the game fills the space instead. */
export function Console({ wanted, embedded, stage, onPress, onHold, onFrame, children }: ConsoleProps) {
    const [room, setRoom] = useState({ w: 0, h: 0 });
    useLayoutEffect(() => {
        const el = stage.current as HTMLDivElement;
        const measure = () => setRoom({ w: el.clientWidth, h: embedded ? Infinity : el.clientHeight });
        measure();
        const o = new ResizeObserver(measure);
        o.observe(el);
        return () => o.disconnect();
    }, [embedded, stage]);

    const touch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    const width = Math.floor(Math.min(room.w, (room.h * W) / H));
    const fits = width >= (touch ? 960 : 800);
    const framed = wanted && fits;
    useLayoutEffect(() => onFrame(framed, fits), [framed, fits, onFrame]);

    // ---- the stick: how far it is pushed, and one menu step for each push ----
    const pushed = useRef<PadButton | null>(null);
    const push = (e: React.PointerEvent<HTMLElement>, end = false) => {
        const el = e.currentTarget;
        const r = (el.parentElement as HTMLElement).getBoundingClientRect();
        const size = (166 / W) * r.width;
        const cx = r.left + (193 / W) * r.width;
        const cy = r.top + (285 / H) * r.height;
        const clamp = (v: number) => Math.max(-1, Math.min(1, v));
        const dx = end ? 0 : clamp((e.clientX - cx) / (size / 2));
        const dy = end ? 0 : clamp((e.clientY - cy) / (size / 2));
        el.style.transform = `translate(${dx * 12}%, ${dy * 12}%)`;
        onHold(dx < -0.25, dx > 0.25);
        const way: PadButton | null = Math.max(Math.abs(dx), Math.abs(dy)) < 0.35 ? null : Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
        if (way && way !== pushed.current) onPress(way);
        pushed.current = way;
    };

    const down = (id: Key) => (e: React.PointerEvent<HTMLElement>) => {
        // Keeps the keyboard focus inside the game.
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        if (id === "stick") return push(e);
        e.currentTarget.classList.add("is-down");
        if (id === "left" || id === "right") onHold(id === "left", id === "right");
        onPress(id);
    };
    const up = (id: Key) => (e: React.PointerEvent<HTMLElement>) => {
        if (id === "stick") return push(e, true);
        e.currentTarget.classList.remove("is-down");
        if (id === "left" || id === "right") onHold(false, false);
    };

    const scale = (width * (SCREEN.w / W)) / LAYOUT;
    return (
        <div ref={stage} className={`ta-stage${embedded ? " is-embedded" : ""}${framed ? " is-framed" : ""}`}>
            <div className="ta-console" style={framed ? { width, height: (width * H) / W } : undefined}>
                <div className="ta-glass" style={framed ? { left: pct(SCREEN.x, W), top: pct(SCREEN.y, H), width: pct(SCREEN.w, W), height: pct(SCREEN.h, H) } : undefined}>
                    <div className="ta-fit" style={framed ? { width: LAYOUT, height: (LAYOUT * SCREEN.h) / SCREEN.w, transform: `scale(${scale})` } : undefined}>{children}</div>
                </div>
                {framed && <img className="ta-shell" src={consoleSrc} alt="" draggable={false} />}
                {framed && KEYS.map((k) => (
                    <button
                        key={k.id}
                        type="button"
                        tabIndex={-1}
                        data-key={k.id}
                        className={k.square ? "ta-key is-flat" : "ta-key"}
                        aria-label={k.label}
                        title={k.label}
                        style={{
                            left: pct(k.x - k.w / 2, W), top: pct(k.y - k.h / 2, H), width: pct(k.w, W), height: pct(k.h, H),
                            borderRadius: k.square ? undefined : "50%",
                            backgroundImage: `url(${consoleSrc})`,
                            backgroundSize: `${(W / k.w) * 100}% ${(H / k.h) * 100}%`,
                            backgroundPosition: `${((k.x - k.w / 2) / (W - k.w)) * 100}% ${((k.y - k.h / 2) / (H - k.h)) * 100}%`,
                        }}
                        onPointerDown={down(k.id)}
                        onPointerMove={k.id === "stick" ? (e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) push(e); } : undefined}
                        onPointerUp={up(k.id)}
                        onPointerCancel={up(k.id)}
                        onContextMenu={(e) => e.preventDefault()}
                        // A click with no pointer comes from assistive technology.
                        onClick={(e) => { if (e.detail === 0 && k.id !== "stick") onPress(k.id as PadButton | "minus" | "home"); }}
                    />
                ))}
            </div>
        </div>
    );
}
