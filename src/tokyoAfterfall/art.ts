// Loads the pictures and makes the recolored versions that the accessibility
// settings need. Each version is made once, the first time it is drawn.
import atlas from "./art/sprites.json";
import spritesSrc from "./art/sprites.png";
import streetSrc from "./art/street.webp";
import fenceSrc from "./art/fence.webp";
import forestSrc from "./art/forest.webp";
import signOffSrc from "./art/sign_off.webp";

export type PlaceId = "forest" | "street" | "fence";
export type BackdropLook = "normal" | "gray" | "dark";
type Canvas = HTMLCanvasElement;
type RGB = [number, number, number];

const SRC: Record<string, string> = { sprites: spritesSrc, street: streetSrc, fence: fenceSrc, forest: forestSrc, signOff: signOffSrc };

function makeCanvas(w: number, h: number): [Canvas, CanvasRenderingContext2D] {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return [c, c.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D];
}

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("A picture did not load"));
        img.src = src;
    });
}

export class Art {
    private cache = new Map<string, Canvas>();
    private constructor(private images: Record<string, HTMLImageElement>) {}

    private static loading: Promise<Art> | null = null;
    static load(): Promise<Art> {
        if (!Art.loading) {
            const names = Object.keys(SRC);
            Art.loading = Promise.all(names.map((n) => loadImage(SRC[n]))).then(
                (imgs) => new Art(Object.fromEntries(names.map((n, i) => [n, imgs[i]]))),
            );
            Art.loading.catch(() => { Art.loading = null; });
        }
        return Art.loading;
    }

    backdrop(name: PlaceId | "signOff", look: BackdropLook): HTMLImageElement | Canvas {
        const img = this.images[name];
        if (look === "normal") return img;
        const key = `${name}:${look}`;
        const hit = this.cache.get(key);
        if (hit) return hit;
        const [c, g] = makeCanvas(img.width, img.height);
        g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height);
        const p = d.data;
        for (let i = 0; i < p.length; i += 4) {
            const l = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
            p[i] = p[i + 1] = p[i + 2] = look === "gray" ? 30 + l * 0.85 : 8 + l * 0.3;
        }
        g.putImageData(d, 0, 0);
        this.cache.set(key, c);
        return c;
    }

    /** A sprite with a one-cell margin, in its own colors or in one flat tint, with or without an outline. */
    sprite(name: string, tint: RGB | null, outline: RGB | null): Canvas {
        const key = `${name}:${tint}:${outline}`;
        const hit = this.cache.get(key);
        if (hit) return hit;
        const [x, y, w, h] = (atlas as unknown as Record<string, number[]>)[name];
        const [c, g] = makeCanvas(w + 2, h + 2);
        g.drawImage(this.images.sprites, x, y, w, h, 1, 1, w, h);
        const d = g.getImageData(0, 0, w + 2, h + 2);
        const p = d.data;
        const solid = new Uint8Array((w + 2) * (h + 2));
        for (let i = 0; i < solid.length; i++) {
            if (p[i * 4 + 3] < 128) continue;
            solid[i] = 1;
            if (tint) {
                // Faces and bone stay a little lighter, as in the mock-ups.
                const l = (p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2]) / 3;
                const t = l > 90 ? 0.4 : 0;
                for (let k = 0; k < 3; k++) p[i * 4 + k] = tint[k] + (255 - tint[k]) * t;
            }
        }
        if (outline) {
            const W = w + 2;
            for (let i = 0; i < solid.length; i++) {
                if (solid[i]) continue;
                const cx = i % W;
                const near = (cx > 0 && solid[i - 1]) || (cx < W - 1 && solid[i + 1]) || solid[i - W] || solid[i + W];
                if (near) {
                    p[i * 4] = outline[0];
                    p[i * 4 + 1] = outline[1];
                    p[i * 4 + 2] = outline[2];
                    p[i * 4 + 3] = 255;
                }
            }
        }
        g.putImageData(d, 0, 0);
        this.cache.set(key, c);
        return c;
    }
}
