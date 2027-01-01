import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Art, PlaceId } from "./art.ts";
import { Game, GameEvent, PLACES } from "./game.ts";
import { Console, keyFor, light } from "./Console.tsx";
import { SceneCanvas } from "./SceneCanvas.tsx";
import { Sound } from "./sound.ts";
import { PadButton, useGamepad } from "./useGamepad.ts";
import {
    applyPreset, CATEGORIES, DEFAULTS, DemoId, loadSettings, Option, Page, PRESETS, presetIsOn, saveSettings, SettingKey, Settings,
} from "./settings.ts";
import titleSrc from "./art/title.webp";
import titleVideo from "./art/title.mp4";
import streetSrc from "./art/street.webp";
import fenceSrc from "./art/fence.webp";
import forestSrc from "./art/forest.webp";
import "./tokyoAfterfall.css";

type Screen =
    | { id: "start" | "title" | "story" | "load" | "extras" | "play" | "pause" }
    | { id: "options"; category: string }
    | { id: "page"; category: string; page: string };

const PAGES: Page[] = CATEGORIES.flatMap((c) => c.pages);

const STARTS: { place: PlaceId; x: number; face: 1 | -1 }[] = [
    { place: "street", x: 760, face: 1 },
    { place: "fence", x: 200, face: 1 },
    { place: "forest", x: 2560, face: -1 },
];

const PICTURES: Record<PlaceId, string> = { street: streetSrc, fence: fenceSrc, forest: forestSrc };

const CONTROLS = [
    ["Move", "Left and right arrows, or A and D", "D-pad or left stick"],
    ["Jump", "Space, up arrow or W", "A"],
    ["Swing the sword", "X or J", "X"],
    ["Run", "Hold Shift", "Hold a shoulder button"],
    ["Pause", "Escape or P", "+"],
    ["Sound on or off", "M", ""],
    ["Switch or full window", "F", ""],
    ["Menus: move", "Arrow keys or Tab", "D-pad or left stick"],
    ["Menus: select, reset, back", "Enter, R, Escape", "A, Y, B"],
];

function useReducedMotion(motion: Settings["motion"]) {
    const [device, setDevice] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
    useEffect(() => {
        const q = window.matchMedia?.("(prefers-reduced-motion: reduce)");
        if (!q) return;
        const on = () => setDevice(q.matches);
        q.addEventListener("change", on);
        return () => q.removeEventListener("change", on);
    }, []);
    return motion === 1 || (motion === 0 && device);
}

const isKeyButton = (el: EventTarget | null) => el instanceof HTMLElement && !!el.closest("button, a, summary");

/**
 * The whole prototype. It fills the element around it. With `embedded` it takes
 * its height from its width, stays quiet until someone presses it, and leaves
 * the page's own keys and focus alone.
 */
export function TokyoAfterfall({ embedded = false }: { embedded?: boolean }) {
    const [settings, setSettings] = useState<Settings>(loadSettings);
    const [stack, setStack] = useState<Screen[]>([{ id: "start" }]);
    const [art, setArt] = useState<Art | null>(null);
    const [failed, setFailed] = useState(false);
    const [pad, setPad] = useState(false);
    const [said, setSaid] = useState("");
    const [note, setNote] = useState("");
    const [teach, setTeach] = useState(false);
    const reduced = useReducedMotion(settings.motion);

    const [{ framed, fits }, setFrame] = useState({ framed: false, fits: true });
    const onFrame = useCallback((f: boolean, can: boolean) => setFrame({ framed: f, fits: can }), []);
    const stage = useRef<HTMLDivElement>(null);
    const root = useRef<HTMLDivElement>(null);
    const view = useRef<HTMLDivElement>(null);
    const game = useRef<Game | null>(null);
    const sound = useRef<Sound>(new Sound());
    const keys = useRef({ left: false, right: false, run: false });
    const padKeys = useRef({ left: false, right: false, run: false });
    const touch = useRef({ left: false, right: false, run: false });
    const noteTimer = useRef(0);
    const teachTimer = useRef(0);
    const loud = useRef<Settings["volume"]>(2);
    const focusMemory = useRef<Record<number, string>>({});

    const top = stack[stack.length - 1];
    const inGame = stack.some((s) => s.id === "play");
    const playing = top.id === "play";

    const load = useCallback(() => {
        setFailed(false);
        Art.load().then(setArt, () => setFailed(true));
    }, []);
    useEffect(load, [load]);

    useEffect(() => {
        saveSettings(settings);
        sound.current.apply(settings);
        game.current?.setSettings(settings);
    }, [settings]);
    useEffect(() => {
        if (game.current) game.current.reduced = reduced;
    }, [reduced]);

    const say = useCallback((text: string, show = false) => {
        // An invisible mark makes a repeated line count as new to a screen reader.
        setSaid((old) => (old === text ? `${text}\u00a0` : text));
        if (!show) return;
        setNote(text);
        window.clearTimeout(noteTimer.current);
        noteTimer.current = window.setTimeout(() => setNote(""), 4200);
    }, []);
    useEffect(() => () => window.clearTimeout(noteTimer.current), []);

    // Try to play as soon as the page opens. Most browsers hold sound back until
    // the first press, which is what the "Press Start" screen is for.
    useEffect(() => {
        const a = sound.current;
        const wake = () => a.wake();
        const hide = () => a.rest(document.hidden);
        const first = ["pointerdown", "pointerup", "keydown"];
        const from: EventTarget = embedded ? (stage.current as HTMLElement) : window;
        if (!embedded) wake();
        first.forEach((n) => from.addEventListener(n, wake));
        document.addEventListener("visibilitychange", hide);
        // On a longer page, scrolling away pauses the game and its music.
        const seen = new IntersectionObserver(([e]) => {
            a.rest(!e.isIntersecting || document.hidden);
            if (!e.isIntersecting) setStack((old) => (old[old.length - 1].id === "play" ? [...old, { id: "pause" }] : old));
        });
        if (embedded) seen.observe(stage.current as HTMLElement);
        return () => {
            seen.disconnect();
            first.forEach((n) => from.removeEventListener(n, wake));
            document.removeEventListener("visibilitychange", hide);
            a.rest(true);
        };
    }, [embedded]);

    // ---- moving between screens ----

    const open = useCallback((s: Screen) => {
        sound.current.select();
        setStack((old) => {
            const el = document.activeElement as HTMLElement | null;
            if (el?.dataset.nav) focusMemory.current[old.length - 1] = el.dataset.nav;
            delete focusMemory.current[old.length];
            return [...old, s];
        });
    }, []);
    const enter = useCallback(() => {
        sound.current.loaded();
        setStack([{ id: "title" }]);
    }, []);
    const back = useCallback(() => {
        sound.current.select();
        setStack((old) => (old.length > 1 ? old.slice(0, -1) : old));
    }, []);

    const onEvent = useCallback((e: GameEvent) => {
        const a = sound.current;
        const hearts = (n: number) => `${n / 2} ${n === 2 ? "heart" : "hearts"} left`;
        if (e.type === "enter") {
            a.ambience(e.place);
            a.song(e.place);
            say(PLACES[e.place].name, true);
        } else if (e.type === "warn") {
            a.cue(e.pan);
            say(`Warning. The ${e.who} is about to attack.`);
        } else if (e.type === "ping") a.ping(e.pan);
        else if (e.type === "strike") a.strike();
        else if (e.type === "swipe") a.swipe();
        else if (e.type === "swing") a.swing();
        else if (e.type === "clang") a.clang();
        else if (e.type === "beaten") {
            a.beaten();
            say(e.who === "spider" ? "The spider is gone" : "The stranger is gone", true);
        }
        else if (e.type === "step") a.step();
        else if (e.type === "jump") a.jump();
        else if (e.type === "coin") {
            a.coin();
            if (e.left) say(`${e.left} ${e.left === 1 ? "coin" : "coins"} to go`, true);
        } else if (e.type === "all-coins") {
            a.done();
            say("You found every coin. Keep walking, or try another setting", true);
        }
        else if (e.type === "hurt") {
            a.hurt();
            say(`Hit. ${hearts(e.health)}`, true);
        } else if (e.type === "fell") {
            a.fall();
            say(`You fell. ${hearts(e.health)}`, true);
        } else if (e.type === "faint") {
            a.faint();
            say("Out of hearts. Starting this place again", true);
        }
        else if (e.type === "edge") say("Stopped at the edge. Jump to cross", true);
    }, [say]);

    const startGame = useCallback((from: (typeof STARTS)[number], how: "new" | "load") => {
        if (!art) return;
        if (how === "new") sound.current.begin();
        else sound.current.loaded();
        setTeach(true);
        window.clearTimeout(teachTimer.current);
        teachTimer.current = window.setTimeout(() => setTeach(false), 14000);
        const g = new Game(art, settings, reduced, onEvent);
        game.current = g;
        if (window.matchMedia?.("(pointer: coarse)").matches) g.attackKey = "";
        setStack([{ id: "title" }, { id: "play" }]);
        focusMemory.current = {};
        g.goTo(from.place, from.x, from.face);
    }, [art, settings, reduced, onEvent]);

    const quit = useCallback(() => {
        game.current = null;
        focusMemory.current = {};
        setNote("");
        setStack([{ id: "title" }]);
    }, []);

    useEffect(() => {
        if (!playing) {
            sound.current.ambience(null);
            sound.current.song(game.current && inGame ? game.current.place : "title", inGame);
            keys.current = { left: false, right: false, run: false };
            touch.current = { left: false, right: false, run: false };
        } else if (game.current) {
            sound.current.ambience(game.current.place);
            sound.current.song(game.current.place);
        }
    }, [playing, inGame]);

    // Pause when the window loses attention.
    useEffect(() => {
        const away = () => {
            keys.current = { left: false, right: false, run: false };
            if (document.hidden) setStack((old) => (old[old.length - 1].id === "play" ? [...old, { id: "pause" }] : old));
        };
        document.addEventListener("visibilitychange", away);
        window.addEventListener("blur", away);
        return () => {
            document.removeEventListener("visibilitychange", away);
            window.removeEventListener("blur", away);
        };
    }, []);

    // ---- settings ----

    const change = useCallback((o: Option, step: 1 | -1, wrap = false) => {
        setSettings((old) => {
            const n = o.values.length;
            let v = (old[o.key] as number) + step;
            if (wrap) v = (v + n) % n;
            if (v < 0 || v >= n) return old;
            return { ...old, [o.key]: v } as Settings;
        });
        sound.current.move();
    }, []);

    // Announce a change, and let an audio setting be heard as it is turned on.
    const before = useRef(settings);
    useEffect(() => {
        const old = before.current;
        before.current = settings;
        const diff = (Object.keys(settings) as SettingKey[]).filter((k) => old[k] !== settings[k]);
        if (diff.length === 1) {
            const o = PAGES.flatMap((p) => p.options).find((x) => x.key === diff[0]);
            if (o) say(`${o.label}: ${o.values[settings[o.key]]}`, playing);
        }
        if (diff.includes("audioCues") && settings.audioCues) sound.current.cue();
        if (diff.includes("volume")) sound.current.coin();
    }, [settings, say, playing]);

    const reset = useCallback(() => {
        if (top.id === "page") {
            const page = PAGES.find((p) => p.id === top.page);
            if (page?.id === "presets") setSettings((old) => applyPreset(old, {}));
            else if (page) setSettings((old) => ({ ...old, ...Object.fromEntries(page.options.map((o) => [o.key, DEFAULTS[o.key]])) }));
            say(`${page?.title} reset to defaults`);
        } else if (top.id === "options") {
            setSettings({ ...DEFAULTS });
            say("Every setting reset to defaults");
        }
    }, [top, say]);

    // ---- focus ----

    useLayoutEffect(() => {
        if (embedded && top.id === "start") return;
        if (top.id === "play") {
            view.current?.focus({ preventScroll: true });
            return;
        }
        const want = focusMemory.current[stack.length - 1];
        const all = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-nav]") ?? []);
        const el = all.find((e) => e.dataset.nav === want) ?? all.find((e) => e.dataset.first !== undefined) ?? all[0];
        el?.focus({ preventScroll: true });
        // Only when the screen changes, not on every setting.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stack.length, top.id, !!art]);

    const moveFocus = useCallback((d: 1 | -1) => {
        const el = document.activeElement as HTMLElement | null;
        const group = el?.closest("[data-group]") ?? root.current?.querySelector("[data-group]");
        const items = Array.from(group?.querySelectorAll<HTMLElement>("[data-nav]") ?? []);
        if (!items.length) return;
        const i = items.indexOf(el as HTMLElement);
        items[i < 0 ? 0 : (i + d + items.length) % items.length].focus();
        sound.current.move();
    }, []);

    const sideways = useCallback((d: 1 | -1) => {
        const el = document.activeElement as HTMLElement | null;
        const key = el?.dataset.setting;
        if (key) {
            const o = PAGES.flatMap((p) => p.options).find((x) => x.key === key);
            if (o) change(o, d);
            return;
        }
        if (top.id !== "options") return;
        const groups = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-group]") ?? []);
        const here = groups.findIndex((g) => g.contains(el));
        const next = groups[here + d];
        const target = next?.querySelector<HTMLElement>("[aria-current]") ?? next?.querySelector<HTMLElement>("[data-nav]");
        target?.focus();
    }, [change, top.id]);

    // ---- keyboard ----

    const pause = useCallback(() => open({ id: "pause" }), [open]);

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        sound.current.wake();
        if (pad) setPad(false);
        const k = e.key;
        light(stage.current, keyFor(k), true);
        const low = k.toLowerCase();
        if (top.id === "start") {
            if (k === "Tab" || k === "Shift") return;
            enter();
            e.preventDefault();
            return;
        }
        if (low === "f") {
            setSettings((old) => ({ ...old, view: old.view ? 0 : 1 }));
            e.preventDefault();
            return;
        }
        if (low === "m") {
            setSettings((old) => {
                if (old.volume) loud.current = old.volume;
                return { ...old, volume: old.volume ? 0 : loud.current };
            });
            e.preventDefault();
            return;
        }
        if (playing) {
            if (k === "Escape" || low === "p") pause();
            else if (k === "ArrowLeft" || low === "a") keys.current.left = true;
            else if (k === "ArrowRight" || low === "d") keys.current.right = true;
            else if (k === "Shift") keys.current.run = true;
            else if (low === "x" || low === "j") {
                if (!e.repeat) game.current?.swing();
            }
            else if (k === "ArrowUp" || low === "w" || (k === " " && !isKeyButton(e.target))) {
                if (!e.repeat) game.current?.jump();
            }
            // The down arrow does nothing here, but must not scroll the page under the game.
            else if (k !== "ArrowDown") return;
            e.preventDefault();
            return;
        }
        if (k === "ArrowDown") moveFocus(1);
        else if (k === "ArrowUp") moveFocus(-1);
        else if (k === "ArrowLeft") sideways(-1);
        else if (k === "ArrowRight") sideways(1);
        else if (k === "Escape" || k === "Backspace") back();
        else if (low === "r" && (top.id === "options" || top.id === "page")) reset();
        else return;
        e.preventDefault();
    };
    const onKeyUp = (e: React.KeyboardEvent) => {
        const low = e.key.toLowerCase();
        light(stage.current, keyFor(e.key), false);
        if (e.key === "ArrowLeft" || low === "a") keys.current.left = false;
        if (e.key === "ArrowRight" || low === "d") keys.current.right = false;
        if (e.key === "Shift") keys.current.run = false;
    };

    // ---- controller ----

    const onPad = (b: PadButton | "minus" | "home") => {
        if (!pad) setPad(true);
        sound.current.wake();
        // A press on the drawn console can come while the page has the focus.
        if (!root.current?.contains(document.activeElement)) {
            (view.current ?? root.current?.querySelector<HTMLElement>("[data-nav]"))?.focus({ preventScroll: true });
        }
        if (b === "minus") {
            const access: Screen = { id: "options", category: "accessibility" };
            if (playing) setStack((old) => [...old, { id: "pause" }, access]);
            else if (top.id === "title" || top.id === "pause") open(access);
            else if (top.id === "start") enter();
            return;
        }
        if (playing) {
            if (b === "home") pause();
            if (b === "a") game.current?.jump();
            if (b === "x") game.current?.swing();
            if (b === "start") pause();
            return;
        }
        if (top.id === "start") return enter();
        if (b === "down") moveFocus(1);
        if (b === "up") moveFocus(-1);
        if (b === "left") sideways(-1);
        if (b === "right") sideways(1);
        if (b === "a") (document.activeElement as HTMLElement | null)?.click();
        if (b === "b" || (b === "start" && top.id === "pause")) back();
        if (b === "y") reset();
    };
    useGamepad(
        onPad,
        (h) => { padKeys.current = { left: h.left, right: h.right, run: h.run }; },
    );

    // The scene reads whatever is held: keyboard, controller or touch.
    useEffect(() => {
        if (!playing) return;
        let frame = 0;
        const tick = () => {
            const g = game.current;
            if (g) {
                const all = [keys.current, padKeys.current, touch.current];
                g.input = { left: all.some((x) => x.left), right: all.some((x) => x.right), run: all.some((x) => x.run) };
            }
            frame = requestAnimationFrame(tick);
        };
        tick();
        return () => cancelAnimationFrame(frame);
    }, [playing]);

    // ---- screens ----

    const resets = top.id === "options" || (top.id === "page" && top.page !== "controls-main");
    const hints = (
        <footer className="ta-hints">
            {top.id !== "extras" && !(top.id === "page" && top.page === "controls-main") && <Hint glyph={pad ? "A" : "Enter"} label="Select" />}
            {resets && <Hint glyph={pad ? "Y" : "R"} label="Reset to Defaults" onClick={reset} />}
            <Hint glyph={pad ? "B" : "Esc"} label="Back" onClick={back} />
        </footer>
    );

    let body: React.ReactNode = null;
    if (top.id === "start") {
        body = (
            <main className="ta-start">
                <h1>Tokyo<br />Afterfall</h1>
                <button data-nav="start" onClick={enter}><span>Press Start</span></button>
            </main>
        );
    } else if (top.id === "title") {
        body = (
            <main className="ta-title">
                <h1>Tokyo Afterfall</h1>
                <nav data-group aria-label="Main menu" className="ta-list">
                    <MenuItem nav="story" onClick={() => open({ id: "story" })}>Story</MenuItem>
                    <MenuItem nav="new" first disabled={!art} onClick={() => startGame(STARTS[0], "new")}>New Game</MenuItem>
                    <MenuItem nav="load" disabled={!art} onClick={() => open({ id: "load" })}>Load Game</MenuItem>
                    <MenuItem nav="options" onClick={() => open({ id: "options", category: "accessibility" })}>Options</MenuItem>
                    <MenuItem nav="extras" onClick={() => open({ id: "extras" })}>Extras</MenuItem>
                </nav>
                {failed ? (
                    <p className="ta-status" role="alert">The scene did not load. <button className="ta-link" onClick={load}>Try again</button></p>
                ) : (
                    <p className="ta-status">{art ? "Works with keyboard, mouse, touch or a controller" : "Loading the scene"}</p>
                )}
            </main>
        );
    } else if (top.id === "options") {
        body = <OptionsScreen start={top.category} onOpen={(category, page) => open({ id: "page", category, page })} hints={hints} />;
    } else if (top.id === "page") {
        const category = CATEGORIES.find((c) => c.id === top.category)!;
        const page = PAGES.find((p) => p.id === top.page)!;
        body = (
            <Frame parent={category.pages.length > 1 ? category.title : undefined} title={page.title} hints={hints}>
                {page.id === "presets" ? (
                    <PresetsPage art={art} settings={settings} reduced={reduced} onPick={(v) => { setSettings((old) => applyPreset(old, v)); sound.current.select(); }} />
                ) : page.id === "controls-main" ? (
                    <ControlsPage />
                ) : (
                    <SettingsPage page={fits ? page : { ...page, options: page.options.filter((o) => o.key !== "view") }} art={art} settings={settings} reduced={reduced} onChange={change} />
                )}
            </Frame>
        );
    } else if (top.id === "load") {
        body = (
            <Frame title="Load Game" hints={hints}>
                <LoadPage onPick={(s) => startGame(s, "load")} />
            </Frame>
        );
    } else if (top.id === "story") {
        body = (
            <Frame title="Story" hints={hints}>
                <div className="ta-prose">
                    <p>Tokyo is empty. The shops are shut, the rain keeps falling, and the forest has started to take the city back.</p>
                    <p>A young girl walks through what is left. Six coins are scattered along her way, and she is not alone out here.</p>
                    <nav data-group aria-label="Story"><MenuItem nav="begin" disabled={!art} onClick={() => startGame(STARTS[0], "new")}>Begin</MenuItem></nav>
                </div>
            </Frame>
        );
    } else if (top.id === "extras") {
        body = (
            <Frame title="Extras" hints={hints}>
                <div className="ta-prose is-long" tabIndex={0} data-nav="about" role="region" aria-label="About this prototype">
                    <p>Tokyo Afterfall is a concept for a 2D handheld game, designed around players with low vision and color blindness.</p>
                    <p>This is a working prototype of its accessibility settings. Change one in Options, then go back to the game to see what it does.</p>
                    <p>The train yard, arrows, sword swing, music and sounds were made for this version.</p>
                    <p>Art credits: the girl is The Blind Huntress by Escape. The hearts are by Snoblin.</p>
                </div>
            </Frame>
        );
    } else if (top.id === "pause") {
        body = (
            <div className="ta-pause" role="dialog" aria-modal="true" aria-label="Paused">
                <h2>Paused</h2>
                {game.current && <p>{game.current.coinsLeft ? `Find the coins: ${6 - game.current.coinsLeft} of 6` : "You found all 6 coins"}</p>}
                <nav data-group aria-label="Pause menu" className="ta-list">
                    <MenuItem nav="resume" onClick={back}>Resume</MenuItem>
                    <MenuItem nav="access" onClick={() => open({ id: "options", category: "accessibility" })}>Accessibility</MenuItem>
                    <MenuItem nav="options" onClick={() => open({ id: "options", category: "gameplay" })}>Options</MenuItem>
                    <MenuItem nav="quit" onClick={quit}>Quit to Title</MenuItem>
                </nav>
            </div>
        );
    }

    const showScene = inGame && playing;
    return (
        <Console wanted={settings.view === 0} embedded={embedded} stage={stage} onPress={onPad} onFrame={onFrame} onHold={(left, right) => { touch.current.left = left; touch.current.right = right; }}>
        {/* The handlers sit here so that keys only work while the prototype has focus. */}
        <div ref={root} className={`ta-root${reduced ? " is-still" : ""}`} data-screen={top.id} onKeyDown={onKeyDown} onKeyUp={onKeyUp} onPointerDown={() => { sound.current.wake(); if (pad) setPad(false); }}>
            {!showScene && (reduced
                ? <img className="ta-backdrop" src={titleSrc} alt="" />
                : <video className="ta-backdrop" src={titleVideo} poster={titleSrc} autoPlay muted loop playsInline aria-hidden="true" tabIndex={-1} />)}
            {showScene && game.current && (
                <main className="ta-play" ref={view} tabIndex={-1}>
                    <h1 className="ta-sr">Tokyo Afterfall</h1>
                    <div className="ta-view">
                        <SceneCanvas game={game.current} running label="Side view of the girl walking. Arrow keys move, Space jumps, X swings the sword, Escape pauses." />
                        {note && <p className="ta-note" aria-hidden="true">{note}</p>}
                        {!note && teach && (
                            <p className="ta-note ta-teach">
                                {(pad ? [["A", "Jump"], ["X", "Sword"], ["+", "Pause"]] : [["<", ""], [">", "Move"], ["Space", "Jump"], ["X", "Sword"], ["Shift", "Run"], ["Esc", "Pause"]]).map(([k, t]) => <span key={k}><kbd>{k}</kbd>{t && ` ${t}`}</span>)}
                            </p>
                        )}
                        {!framed && <div className="ta-corner">
                            <button className="ta-pausebtn" onClick={pause}><kbd aria-hidden="true">{pad ? "+" : "Esc"}</kbd><span>Pause</span></button>
                        </div>}
                    </div>
                    {!framed && <TouchPad touch={touch} onJump={() => game.current?.jump()} onSwing={() => game.current?.swing()} />}
                </main>
            )}
            {body}
            <p className="ta-sr" aria-live="assertive">{said}</p>
        </div>
        </Console>
    );
}

// ---- pieces ----

/** Hovering selects, but only when the mouse really moves, not when a new screen opens under it. */
function followMouse(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse" || (!e.movementX && !e.movementY)) return;
    if (document.activeElement !== e.currentTarget) e.currentTarget.focus({ preventScroll: true });
}

function MenuItem({ nav, first, disabled, current, onClick, onFocus, children }: {
    nav: string; first?: boolean; disabled?: boolean; current?: boolean; onClick: () => void; onFocus?: () => void; children: React.ReactNode;
}) {
    return (
        <button
            className="ta-item"
            data-nav={nav}
            data-first={first ? "" : undefined}
            aria-current={current ? "true" : undefined}
            aria-disabled={disabled || undefined}
            onClick={disabled ? undefined : onClick}
            onFocus={onFocus}
            onPointerMove={current === undefined ? followMouse : undefined}
        >
            {children}
        </button>
    );
}

function Hint({ glyph, label, onClick }: { glyph: string; label: string; onClick?: () => void }) {
    const inner = <><kbd>{glyph}</kbd>{label}</>;
    return onClick ? <button className="ta-hint" onClick={onClick}>{inner}</button> : <span className="ta-hint">{inner}</span>;
}

function Frame({ parent, title, hints, children }: { parent?: string; title: string; hints: React.ReactNode; children: React.ReactNode }) {
    return (
        <div className="ta-frame">
            <header>
                {parent && <span className="ta-parent">{parent}</span>}
                <h1>{title}</h1>
            </header>
            <main>{children}</main>
            {hints}
        </div>
    );
}

function OptionsScreen({ start, onOpen, hints }: { start: string; onOpen: (category: string, page: string) => void; hints: React.ReactNode }) {
    const [picked, setPicked] = useState(start);
    const category = CATEGORIES.find((c) => c.id === picked)!;
    const right = useRef<HTMLElement>(null);
    return (
        <Frame title="Options" hints={hints}>
            <div className="ta-columns">
                <nav data-group aria-label="Options" className="ta-list">
                    {CATEGORIES.map((c) => (
                        <MenuItem key={c.id} nav={c.id} first={c.id === start} current={c.id === picked} onFocus={() => setPicked(c.id)} onClick={() => {
                            setPicked(c.id);
                            if (c.pages.length === 1) onOpen(c.id, c.pages[0].id);
                            else right.current?.querySelector<HTMLElement>("[data-nav]")?.focus();
                        }}>{c.title}</MenuItem>
                    ))}
                </nav>
                <nav data-group ref={right} aria-label={category.title} className="ta-list">
                    {category.pages.map((p) => <MenuItem key={p.id} nav={p.id} onClick={() => onOpen(category.id, p.id)}>{p.title}</MenuItem>)}
                </nav>
            </div>
        </Frame>
    );
}

function LoadPage({ onPick }: { onPick: (s: (typeof STARTS)[number]) => void }) {
    const [place, setPlace] = useState<PlaceId>(STARTS[0].place);
    return (
        <div className="ta-split">
            <nav data-group aria-label="Places" className="ta-list">
                {STARTS.map((s) => <MenuItem key={s.place} nav={s.place} onFocus={() => setPlace(s.place)} onClick={() => onPick(s)}>{PLACES[s.place].name}</MenuItem>)}
            </nav>
            <section className="ta-preview" aria-label="Chosen place">
                <h2>{PLACES[place].name}</h2>
                <img className="ta-shot" src={PICTURES[place]} alt="" />
                <p>{PLACES[place].about}</p>
            </section>
        </div>
    );
}

function Preview({ art, settings, reduced, demo, title, help }: { art: Art | null; settings: Settings; reduced: boolean; demo?: DemoId; title: string; help: string }) {
    const game = useMemo(
        () => (art && demo ? new Game(art, settings, reduced, () => {}, demo) : null),
        // A new scene only for a new subject. Settings are passed in below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [art, demo, reduced],
    );
    useEffect(() => {
        if (!game) return;
        game.setSettings(settings);
        game.restartDemo();
    }, [game, settings]);
    return (
        <section className="ta-preview" aria-label={`${title} preview`}>
            <h2>{title}</h2>
            {demo && <div className="ta-screen">{game && <SceneCanvas game={game} running={!reduced} label={`Preview of ${title} with your current settings`} />}</div>}
            <p id="ta-help">{help}</p>
        </section>
    );
}

function SettingsPage({ page, art, settings, reduced, onChange }: {
    page: Page; art: Art | null; settings: Settings; reduced: boolean; onChange: (o: Option, step: 1 | -1, wrap?: boolean) => void;
}) {
    const [key, setKey] = useState<SettingKey>(page.options[0].key);
    const active = page.options.find((o) => o.key === key) ?? page.options[0];
    return (
        <div className="ta-split">
            <div data-group role="group" aria-label={page.title} className="ta-rows">
                {page.options.map((o) => {
                    const v = settings[o.key] as number;
                    const on = o.key === key;
                    const arrow = (step: 1 | -1, glyph: string) => {
                        const can = v + step >= 0 && v + step < o.values.length;
                        return (
                            <span className={`ta-arrow${can ? " can" : ""}`} aria-hidden="true" onClick={(e) => { e.stopPropagation(); setKey(o.key); if (can) onChange(o, step); }}>
                                {can ? glyph : "•"}
                            </span>
                        );
                    };
                    return (
                        <button
                            key={o.key}
                            className={`ta-row${on ? " is-active" : ""}`}
                            data-nav={o.key}
                            data-setting={o.key}
                            aria-label={`${o.label}: ${o.values[v]}`}
                            aria-describedby={on ? "ta-help" : undefined}
                            onFocus={() => setKey(o.key)}
                            onPointerMove={followMouse}
                            onClick={() => onChange(o, 1, true)}
                        >
                            <span className="ta-name">{o.label}</span>
                            {arrow(-1, "<")}
                            <span className="ta-value">{o.values[v]}</span>
                            {arrow(1, ">")}
                        </button>
                    );
                })}
            </div>
            <Preview art={art} settings={settings} reduced={reduced} demo={active.demo} title={active.label} help={active.help} />
        </div>
    );
}

function PresetsPage({ art, settings, reduced, onPick }: { art: Art | null; settings: Settings; reduced: boolean; onPick: (v: Partial<Settings>) => void }) {
    const [id, setId] = useState(PRESETS[0].id);
    const active = PRESETS.find((p) => p.id === id)!;
    const shown = useMemo(() => applyPreset(settings, active.values), [settings, active]);
    return (
        <div className="ta-split">
            <div data-group role="group" aria-label="Accessibility Presets" className="ta-rows">
                {PRESETS.map((p) => {
                    const on = presetIsOn(settings, p.values);
                    return (
                        <button
                            key={p.id}
                            className={`ta-row${p.id === id ? " is-active" : ""}`}
                            data-nav={p.id}
                            aria-pressed={on}
                            aria-describedby={p.id === id ? "ta-help" : undefined}
                            onFocus={() => setId(p.id)}
                            onPointerMove={followMouse}
                            onClick={() => onPick(on ? {} : p.values)}
                        >
                            <span className="ta-name">{p.title}</span>
                            <span className="ta-value ta-wide">{on ? "In Use" : "Use"}</span>
                        </button>
                    );
                })}
            </div>
            <Preview art={art} settings={shown} reduced={reduced} demo={active.demo} title={active.title} help={active.help} />
        </div>
    );
}

function ControlsPage() {
    return (
        <div className="ta-tablewrap" tabIndex={0} data-nav="controls" role="region" aria-label="Control list">
            <table>
                <thead><tr><th scope="col">Action</th><th scope="col">Keyboard</th><th scope="col">Controller</th></tr></thead>
                <tbody>{CONTROLS.map(([a, k, p]) => <tr key={a}><th scope="row">{a}</th><td>{k}</td><td>{p}</td></tr>)}</tbody>
            </table>
        </div>
    );
}

function TouchPad({ touch, onJump, onSwing }: { touch: React.MutableRefObject<{ left: boolean; right: boolean; run: boolean }>; onJump: () => void; onSwing: () => void }) {
    const hold = (k: "left" | "right" | "run") => {
        const set = (v: boolean) => (e: React.PointerEvent) => {
            e.preventDefault();
            touch.current[k] = v;
        };
        return { onPointerDown: set(true), onPointerUp: set(false), onPointerCancel: set(false), onPointerLeave: set(false), onContextMenu: (e: React.MouseEvent) => e.preventDefault() };
    };
    return (
        <div className="ta-touch">
            <div aria-hidden="true"><span {...hold("left")}>&lt;</span><span {...hold("right")}>&gt;</span></div>
            <div aria-hidden="true"><span {...hold("run")}>Run</span><span onPointerDown={(e) => { e.preventDefault(); onSwing(); }}>Hit</span><span onPointerDown={(e) => { e.preventDefault(); onJump(); }}>Jump</span></div>
        </div>
    );
}

export default TokyoAfterfall;
