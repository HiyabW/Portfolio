import { useEffect, useRef } from "react";
import { Game } from "./game.ts";

/** Runs one Game on one canvas, at the size the page gives it. */
export function SceneCanvas({ game, running, label }: { game: Game; running: boolean; label: string }) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current as HTMLCanvasElement;
        const g = canvas.getContext("2d") as CanvasRenderingContext2D;
        let frame = 0;
        let last = performance.now();
        const fit = () => {
            const r = canvas.getBoundingClientRect();
            const scale = Math.min(window.devicePixelRatio || 1, 2, 2200 / Math.max(1, r.width));
            game.pixel = scale;
            const w = Math.max(1, Math.round(r.width * scale));
            const h = Math.max(1, Math.round(r.height * scale));
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
            }
        };
        const size = new ResizeObserver(() => {
            fit();
            game.draw(g, canvas.width, canvas.height, 0);
        });
        size.observe(canvas);
        const tick = (now: number) => {
            const dt = Math.min(0.1, (now - last) / 1000);
            last = now;
            if (running) {
                // Small fixed steps, so a slow frame can't carry her over a hazard.
                let left = dt;
                while (left > 0) {
                    game.step(Math.min(left, 1 / 60));
                    left -= 1 / 60;
                }
            }
            // The console can change size around the canvas, which a ResizeObserver does not report.
            fit();
            game.draw(g, canvas.width, canvas.height, running ? dt : 0);
            frame = requestAnimationFrame(tick);
        };
        fit();
        frame = requestAnimationFrame(tick);
        return () => {
            cancelAnimationFrame(frame);
            size.disconnect();
        };
    }, [game, running]);

    return <canvas ref={ref} className="ta-canvas" role="img" aria-label={label} />;
}
