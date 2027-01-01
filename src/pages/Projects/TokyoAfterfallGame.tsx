import React, { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import "./TokyoAfterfallGame.css";

// The game has its own art and music, so it loads on its own, after the page.
const Game = lazy(() => import("../../tokyoAfterfall/TokyoAfterfall.tsx").then((m) => ({ default: m.TokyoAfterfall })));

/** The playable prototype, placed in the case study. */
function TokyoAfterfallGame() {
    return (
        <figure className="taGame">
            <div className="taGameStage">
                <Suspense fallback={<p className="taGameLoading">Loading the game</p>}>
                    <Game embedded />
                </Suspense>
            </div>
            <figcaption>
                Play it here with a keyboard, mouse, touch or controller, or{" "}
                <Link to="/projects/tokyoAfterfall/play">open it on its own page</Link>. In this version the second
                color pair is yellow and blue, which stays distinct with protanopia.
                <span className="taGameCredits">
                    Art credits: the girl is from{" "}
                    <a href="https://escape-pixel.itch.io/shadow-series-the-blind-huntress" target="_blank" rel="noreferrer">
                        SHADOW Series, The Blind Huntress
                    </a>{" "}
                    by Escape, and the hearts are by{" "}
                    <a href="https://snoblin.itch.io" target="_blank" rel="noreferrer">Snoblin</a>. The rainy yard in the
                    mock-ups further down is by Ryan Haight.
                </span>
            </figcaption>
        </figure>
    );
}

export default TokyoAfterfallGame;
