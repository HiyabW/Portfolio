import type { ComponentType } from "react";

import still from "../../shiqi/img/poster.webp";

/** Her still picture, shown until she is ready to move */
export const STILL: string = still;

/** The part of it that is the face in the menu (public/images/home/me-3d.webp): left, top, width and height, from 0 to 1 */
export const HEADSHOT = [223 / 780, 100 / 1040, 330 / 780, 374 / 1040];

let asked: Promise<void> | null = null;
let picture: HTMLImageElement | null = null; // kept, so the browser doesn't drop it before it is needed

/** The 3D character at the top of About, once her code is in */
export let Character: ComponentType<any> | null = null;

/**
 * She brings three.js along, so she loads on her own rather than with every page. Asking early means that she is there
 * when About opens, for the menu's photo to grow into. Safe to call often.
 */
export const loadCharacter = () => {
    if (!picture) {
        picture = new Image();
        picture.onerror = () => { picture = null; }; // the next call tries again
        picture.src = STILL;
    }
    asked ??= import("../../shiqi").then(
        (module) => {
            Character = module.default;
            import("../../shiqi/Scene").catch(() => {}); // her 3D half, so that it doesn't wait its turn later
        },
        () => { asked = null; }
    );
    return asked;
};
