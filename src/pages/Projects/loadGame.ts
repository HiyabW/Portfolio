/** The game has its own art and music, so it loads on its own. Asking early means it is there when its page opens. */
export const loadGame = () => import("../../tokyoAfterfall/TokyoAfterfall.tsx");
