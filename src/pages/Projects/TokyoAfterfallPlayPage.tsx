import React, { lazy, Suspense } from "react";

const Game = lazy(() => import("../../tokyoAfterfall/TokyoAfterfall.tsx").then((m) => ({ default: m.TokyoAfterfall })));

/** The playable prototype, over the whole window. */
const TokyoAfterfallPlayPage = () => (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "var(--bg)" }}>
        <Suspense fallback={null}>
            <Game />
        </Suspense>
    </div>
);

export default TokyoAfterfallPlayPage;
