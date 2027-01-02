import "./becomeHer.css";

/**
 * Opening About: the photo in the menu grows until it fills the window, moves over the character until the eyes meet,
 * and fades, so that one turns into the other.
 */

// The whole photo that the one in the menu (me.jpg) is cut from. Places and sizes are parts of the photo's own width and height.
const PHOTO = "/images/home/me-large.webp";
const SHAPE = 1920 / 1280; // height for each width
const CUT = { x: 318 / 1536, y: 290 / 2304, width: 1080 / 1536 }; // what the menu shows, a square
const EYES = { x: 895 / 1536, y: 752 / 2304, apart: 204 / 1536 }; // the point between them, and the distance
const HER_EYES = { x: 389.5 / 780, y: 310 / 1040, apart: 101 / 780 }; // the same in her still picture

const FILL = 480;
const MOVE = 420;
const FADE = 460;

type Place = { x: number; y: number; width: number }; // where the top left corner of the whole photo goes, and how wide it is

let photo: HTMLImageElement | null = null;

/** Asks for the large photo ahead of time. Safe to call often. */
export const loadPhoto = () => {
    if (photo) return;
    photo = new Image();
    photo.onerror = () => { photo = null; }; // the next call tries again
    photo.alt = "";
    photo.src = PHOTO;
};

let busy = false;

const wait = (ms: number) => new Promise<boolean>((done) => setTimeout(() => done(false), ms));

const filling = (): Place => {
    const { innerWidth: w, innerHeight: h } = window;
    const width = Math.max(w, h / SHAPE);
    // Her eyes as near to the middle as the photo's edges allow
    const keep = (at: number, size: number, room: number) => Math.min(0, Math.max(room - size, at));
    return { width, x: keep(w / 2 - EYES.x * width, width, w), y: keep(h * 0.4 - EYES.y * width * SHAPE, width * SHAPE, h) };
};

const overHer = (her: DOMRect): Place => {
    const width = (her.width * HER_EYES.apart) / EYES.apart;
    return {
        width,
        x: her.left + her.width * HER_EYES.x - width * EYES.x,
        y: her.top + her.height * HER_EYES.y - width * SHAPE * EYES.y,
    };
};

/** Answers false, having done nothing, when the photo isn't here in time. */
export async function becomeHer(from: HTMLElement, open: () => Promise<void>): Promise<boolean> {
    if (busy) return true; // a second click
    busy = true;
    try {
        return await play(from, open);
    } finally {
        busy = false;
    }
}

async function play(from: HTMLElement, open: () => Promise<void>): Promise<boolean> {
    loadPhoto();
    const image = photo!;
    const here = await Promise.race([image.decode().then(() => true, () => false), wait(500)]);
    if (!here) return false;

    const cover = document.createElement("div");
    cover.className = "becomeHer";
    cover.setAttribute("aria-hidden", "true");
    cover.append(image);

    // The menu's photo is a tall cut of the square: it fills its height, and loses a little at the sides
    const box = from.getBoundingClientRect();
    const whole = box.height / CUT.width;
    const start: Place = {
        width: whole,
        x: box.left + box.width / 2 - box.height / 2 - CUT.x * whole,
        y: box.top - CUT.y * whole * SHAPE,
    };
    const full = filling();
    image.style.width = `${full.width}px`;
    const put = ({ x, y, width }: Place) => ({ transform: `translate(${x}px, ${y}px) scale(${width / full.width})` });
    const hole = `inset(${box.top}px ${window.innerWidth - box.right}px ${window.innerHeight - box.bottom}px ${box.left}px round 8px)`;

    document.body.append(cover);
    try {
        const grow = { duration: FILL, easing: "cubic-bezier(0.6, 0, 0.2, 1)", fill: "forwards" as const };
        cover.animate([{ clipPath: hole }, { clipPath: "inset(0px round 0px)" }], grow);
        await image.animate([put(start), put(full)], grow).finished;

        await open(); // out of sight, behind the photo

        const still = document.querySelector<HTMLImageElement>(".aboutIntro img");
        const intro = still?.closest<HTMLElement>(".aboutIntro");
        if (still && intro) {
            intro.style.setProperty("--wait", `${MOVE - 200}ms`); // the words come as the photo goes
            still.closest<HTMLElement>(".arrive")?.style.setProperty("animation", "none"); // she is already there
            await Promise.race([still.decode().catch(() => {}), wait(600)]);
            image.animate([put(full), put(overHer(still.getBoundingClientRect()))], {
                duration: MOVE,
                easing: "cubic-bezier(0.5, 0, 0.15, 1)",
                fill: "forwards",
            });
        }
        const go = { delay: still ? MOVE - 60 : 0, duration: FADE, easing: "ease-in-out", fill: "forwards" as const };
        image.animate([{ filter: "blur(0px)" }, { filter: "blur(22px)" }], go); // so that only one smile shows at a time
        await cover.animate([{ opacity: 1 }, { opacity: 0 }], go).finished;
    } finally {
        cover.remove();
        image.getAnimations().forEach((animation) => animation.cancel());
    }
    return true;
}
