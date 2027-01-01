import { useEffect, useRef } from "react";

export type PadButton = "up" | "down" | "left" | "right" | "a" | "b" | "x" | "y" | "run" | "start";
export type PadHeld = Record<PadButton, boolean>;

const NONE: PadHeld = { up: false, down: false, left: false, right: false, a: false, b: false, x: false, y: false, run: false, start: false };

/** Reports presses as they happen, and what is held down on every frame. */
export function useGamepad(onPress: (b: PadButton) => void, onHeld: (h: PadHeld) => void) {
    const press = useRef(onPress);
    const hold = useRef(onHeld);
    press.current = onPress;
    hold.current = onHeld;

    useEffect(() => {
        let frame = 0;
        let before = NONE;
        let used = false;
        const tick = () => {
            frame = requestAnimationFrame(tick);
            let pad: Gamepad | null = null;
            try {
                pad = Array.from(navigator.getGamepads?.() ?? []).find((p) => p && p.connected) ?? null;
            } catch {
                return; // Some embedded pages are not allowed to read controllers.
            }
            if (!pad) {
                if (used) {
                    hold.current(NONE);
                    before = NONE;
                    used = false;
                }
                return;
            }
            const on = (i: number) => !!pad?.buttons[i]?.pressed;
            // Nintendo pads have A on the right and B at the bottom.
            const nin = /nintendo|pro controller|joy-con|057e/i.test(pad.id);
            const [ax = 0, ay = 0] = pad.axes;
            const now: PadHeld = {
                up: on(12) || ay < -0.5,
                down: on(13) || ay > 0.5,
                left: on(14) || ax < -0.4,
                right: on(15) || ax > 0.4,
                a: on(nin ? 1 : 0),
                b: on(nin ? 0 : 1),
                x: on(nin ? 3 : 2),
                y: on(nin ? 2 : 3),
                run: on(5) || on(7) || on(4) || on(6),
                start: on(9),
            };
            const any = Object.values(now).some(Boolean);
            if (any) used = true;
            (Object.keys(now) as PadButton[]).forEach((b) => {
                if (now[b] && !before[b]) press.current(b);
            });
            before = now;
            if (used) hold.current(now);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, []);
}
