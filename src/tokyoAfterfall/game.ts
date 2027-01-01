// The live scene. It knows nothing about React: the app feeds it settings and
// input, and the same class draws both the game and the small menu previews.
import { Art, BackdropLook, PlaceId } from "./art.ts";
import { DemoId, Settings } from "./settings.ts";

export const WORLD_W = 2702;
export const WORLD_H = 1080;
const CELL = 7.31; // one pixel of the girl, in world units
const BIG_CELL = 13.69; // one pixel of the spider

type RGB = [number, number, number];
type Hole = { from: number; to: number };
type Place = { name: string; about: string; ground: number; left?: PlaceId; right?: PlaceId; min: number; max: number; coins: number[]; hole?: Hole };

export const PLACES: Record<PlaceId, Place> = {
    forest: { name: "The overgrown ruins", about: "A spider guards the path. Its tongue reaches a long way", ground: 957, right: "street", min: 1290, max: WORLD_W, coins: [2120, 1500] },
    street: { name: "The seaside shops", about: "Something is waiting by the shutters", ground: 984, left: "forest", right: "fence", min: 0, max: WORLD_W, coins: [330, 2250] },
    fence: { name: "The fenced yard", about: "Rain, and a hole in the ground", ground: 968, left: "street", min: 0, max: 2420, coins: [820, 2200], hole: { from: 1640, to: 1820 } },
};

const SPIDER = { x: 748, w: 32 * BIG_CELL, y: 672 };
// The stranger by the shops: where it waits, how close it lets her come,
// and how far it can leap.
const LURK = { home: 1527, notice: 430, leap: 470, speed: 1350 };
const REACH = 1985; // the tongue never goes further than this
const COLORS: { player: RGB; enemy: RGB }[] = [
    { player: [255, 0, 0], enemy: [24, 44, 255] },
    { player: [255, 221, 0], enemy: [20, 40, 190] },
];
const WHITE: RGB = [255, 255, 255];
const HUD_FONT = '6px "Press Start 2P", monospace';
const INK: RGB = [12, 12, 16];

// The sword: how long a swing takes, how far it reaches, and how many hits end a fight.
const SWING = { time: 0.32, reach: 185 };
const LIFE = { spider: 5, stranger: 3 };
type Foe = keyof typeof LIFE;

// Attack frames: how long each is shown, and which rows the tongue covers.
const HIT = [
    { t: 0.17, r0: 7, r1: 10, core: null },
    { t: 0.13, r0: 6, r1: 12, core: 1 },
    { t: 0.2, r0: 5, r1: 13, core: 2 },
    { t: 0.24, r0: 5, r1: 13, core: 1 },
    { t: 0.2, r0: 7, r1: 11, core: 1 },
    { t: 0.24, r0: 9, r1: 9, core: null },
] as const;
const HIT_TOTAL = HIT.reduce((a, f) => a + f.t, 0);

export type Input = { left: boolean; right: boolean; run: boolean };
export type GameEvent =
    | { type: "enter"; place: PlaceId }
    | { type: "ping"; pan: number }
    | { type: "warn"; pan: number; who: Foe }
    | { type: "coin"; count: number; left: number }
    | { type: "beaten"; who: Foe }
    | { type: "hurt" | "fell"; health: number }
    | { type: "strike" | "swing" | "clang" | "swipe" | "step" | "jump" | "faint" | "all-coins" | "edge" };

type GirlState = "free" | "hit" | "fall" | "faint";

export class Game {
    input: Input = { left: false, right: false, run: false };
    place: PlaceId = "street";
    coins = 14;
    health = 5; // half hearts, as in the mock-ups: two and a half of four
    stamina = 1;
    /** What the HUD shows under the sword. */
    attackKey = "X";
    /** Canvas pixels for each pixel of the page. */
    pixel = 1;
    private taken = new Set<string>();
    private life = { ...LIFE };
    private gone: Record<Foe, number> = { spider: 0, stranger: 0 }; // seconds since each was beaten
    private flash: Record<Foe, number> = { spider: 0, stranger: 0 };
    private cut = 9; // seconds since the last swing began
    private cutLanded = false;
    private x = 1000;
    private face: 1 | -1 = 1;
    private air = 0;
    private vy = 0;
    private moving = false;
    private running = false;
    private state: GirlState = "free";
    private st = 0;
    private safe = 0;
    private edgeSaid = false;
    private letGo = false; // after a fall, wait for the keys to come up
    private spider: "idle" | "warn" | "hit" = "idle";
    private sp = 0;
    private landed = false;
    private lurk: "wait" | "warn" | "leap" | "rest" | "back" = "wait";
    private lt = 0;
    private lx = LURK.home;
    private lface: 1 | -1 = 1;
    private tongueTo = REACH;
    private time = 0;
    private walkT = 0;
    private camX: number | null = null;
    private pingT = 0;

    constructor(private art: Art, public settings: Settings, public reduced: boolean, private emit: (e: GameEvent) => void, private demo?: DemoId) {
        if (demo) this.startDemo(demo);
        else this.health = settings.healthBuffs ? 8 : 5;
    }

    get coinsLeft() {
        return 6 - this.taken.size;
    }

    /** Turning the health buff on refills health straight away. */
    setSettings(s: Settings) {
        if (s.healthBuffs !== this.settings.healthBuffs) this.health = s.healthBuffs ? 8 : Math.min(this.health, 5);
        this.settings = s;
    }

    goTo(place: PlaceId, x: number, face: 1 | -1 = 1) {
        this.place = place;
        this.x = x;
        this.face = face;
        this.air = this.vy = 0;
        this.state = "free";
        this.spider = "idle";
        this.sp = 0;
        this.lurk = "wait";
        this.lt = 0;
        this.lx = LURK.home;
        this.lface = 1;
        this.camX = null;
        this.emit({ type: "enter", place });
    }

    jump() {
        if (this.state !== "free" || this.air > 0) return;
        this.vy = 1700;
        this.air = 1;
        this.emit({ type: "jump" });
    }

    swing() {
        if (this.state !== "free" || this.cut < SWING.time + 0.08) return;
        this.cut = 0;
        this.cutLanded = false;
        this.emit({ type: "swing" });
    }

    describe(): string {
        const p = PLACES[this.place];
        const left = p.coins.filter((_, i) => !this.taken.has(`${this.place}${i}`)).length;
        return `${p.name}. Health ${this.health / 2} of 4 hearts. ${this.coins} coins. ${left} ${left === 1 ? "coin" : "coins"} left here.`;
    }

    // ---- simulation ----

    step(dt: number) {
        this.time += dt;
        if (this.demo) this.runDemo(this.demo);
        const p = PLACES[this.place];
        this.st += dt;
        this.safe = Math.max(0, this.safe - dt);
        this.cut += dt;
        for (const f of ["spider", "stranger"] as Foe[]) {
            this.flash[f] = Math.max(0, this.flash[f] - dt);
            if (this.life[f] === 0) this.gone[f] += dt;
        }
        if (!this.demo && this.cut > 0.07 && this.cut < 0.22 && !this.cutLanded && this.state === "free") this.land();

        if (this.state === "free") this.walk(dt, p);
        else if (this.state === "hit" && this.st > 1.35) {
            this.state = "free";
            this.safe = 1.4;
        } else if (this.state === "fall" && this.st > 0.9) this.afterFall(p);
        else if (this.state === "faint" && this.st > 2.1) {
            this.health = this.settings.healthBuffs ? 8 : 5;
            if (this.place === "forest") this.goTo("forest", 2560, -1);
            else this.goTo(this.place, 200, 1);
            this.safe = 1.4;
        }
        if (this.place === "forest") this.stepSpider(dt);
        if (this.place === "street" && !this.demo) this.stepStranger(dt);
        if (!this.demo && this.settings.directionalAid === 2 && this.state === "free") {
            this.pingT += dt;
            if (this.pingT > 2.6) {
                this.pingT = 0;
                const t = this.target();
                if (t !== null) this.emit({ type: "ping", pan: (t - this.x) / 900 });
            }
        }
    }

    private walk(dt: number, p: Place) {
        let dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
        if (!dir) this.letGo = false;
        if (this.letGo) dir = 0;
        this.moving = dir !== 0;
        this.running = this.moving && this.input.run && this.stamina > 0.02;
        if (this.running && !this.settings.staminaBuffs) this.stamina = Math.max(0, this.stamina - dt / 2);
        else if (!this.input.run || !this.moving) this.stamina = Math.min(1, this.stamina + dt / 2.5);
        if (this.settings.staminaBuffs) this.stamina = 1;
        if (dir) {
            this.face = dir as 1 | -1;
            let nx = this.x + dir * (this.running ? 640 : 360) * dt;
            const h = p.hole;
            if (h && this.settings.fallPrevention && this.air === 0) {
                const a = h.from - 30;
                const b = h.to + 30;
                const stop = (this.x <= a && nx > a && a) || (this.x >= b && nx < b && b);
                if (stop) {
                    nx = stop;
                    this.moving = false;
                    if (!this.edgeSaid) this.emit({ type: "edge" });
                    this.edgeSaid = true;
                } else this.edgeSaid = false;
            }
            this.x = nx;
            if (this.moving) {
                const was = Math.floor(this.walkT * 4);
                this.walkT += dt * (this.running ? 1.7 : 1);
                if (this.air === 0 && Math.floor(this.walkT * 4) !== was && !this.demo) this.emit({ type: "step" });
            }
        } else this.walkT = 0;
        if (this.air > 0 || this.vy > 0) {
            this.vy -= 4200 * dt;
            this.air = Math.max(0, this.air + this.vy * dt);
            if (this.air === 0) this.vy = 0;
        }
        // Edges of the place
        if (this.x < 30 && p.left && !this.demo) return this.goTo(p.left, WORLD_W - 90, -1);
        if (this.x > WORLD_W - 30 && p.right && !this.demo) return this.goTo(p.right, 90, 1);
        this.x = Math.max(Math.max(p.min, p.left ? 0 : 50), Math.min(Math.min(p.max, WORLD_W - 20), this.x));
        if (!this.demo) this.pickUp(p);
        const h = p.hole;
        if (h && this.air === 0 && this.x > h.from + 12 && this.x < h.to - 12) {
            this.state = "fall";
            this.st = 0;
            this.emit({ type: "fell", health: this.takeDamage() });
        }
    }

    private pickUp(p: Place) {
        p.coins.forEach((cx, i) => {
            const id = `${this.place}${i}`;
            if (this.taken.has(id) || Math.abs(cx - this.x) > 70) return;
            this.taken.add(id);
            this.coins++;
            this.emit({ type: "coin", count: this.coins, left: this.coinsLeft });
            if (this.coinsLeft === 0) this.emit({ type: "all-coins" });
        });
    }

    private takeDamage() {
        this.health = Math.max(0, this.health - (this.settings.healthBuffs ? 1 : 2));
        return this.health;
    }

    private afterFall(p: Place) {
        const h = p.hole as Hole;
        if (this.health === 0) return this.faint();
        this.x = this.face === 1 ? h.from - 110 : h.to + 110;
        this.letGo = true;
        this.state = "free";
        this.safe = 1.4;
    }

    private faint() {
        this.state = "faint";
        this.st = 0;
        this.emit({ type: "faint" });
    }

    private stepSpider(dt: number) {
        if (!this.life.spider) return;
        this.sp += dt;
        const warn = this.warnTime;
        if (this.spider === "idle") {
            const near = this.x < REACH - 15 && (this.state === "free" || !!this.demo);
            if (this.sp > 1.7 && near && this.safe === 0) {
                this.spider = "warn";
                this.sp = 0;
                if (this.settings.audioCues) this.emit({ type: "warn", who: "spider", pan: (SPIDER.x + SPIDER.w / 2 - this.x) / 900 });
            }
        } else if (this.spider === "warn") {
            if (this.sp >= warn) {
                this.spider = "hit";
                this.sp = 0;
                this.landed = false;
                this.tongueTo = REACH;
                this.emit({ type: "strike" });
            }
        } else {
            // Only the first moment of the attack can hit, so a jump is enough.
            if (!this.landed && this.sp < 0.14 && this.state === "free" && this.x < REACH && this.air < 190) {
                this.landed = true;
                this.tongueTo = Math.min(REACH, this.x + 40);
                this.getHit(-1);
            }
            if (this.sp >= HIT_TOTAL) {
                this.spider = "idle";
                this.sp = 0;
            }
        }
    }

    /** Does this swing touch the enemy in this place? */
    private land() {
        const foe: Foe | null = this.place === "forest" ? "spider" : this.place === "street" ? "stranger" : null;
        if (!foe || this.life[foe] === 0) return;
        const at = foe === "spider" ? SPIDER.x + SPIDER.w * 0.75 : this.lx;
        const gap = (at - this.x) * this.face;
        if (gap < -60 || gap > SWING.reach + (foe === "spider" ? 30 : 0) || this.air > 230) return;
        this.cutLanded = true;
        this.life[foe]--;
        this.flash[foe] = 0.18;
        if (this.life[foe] === 0) {
            this.emit({ type: "beaten", who: foe });
            return;
        }
        this.emit({ type: "clang" });
        // A hit breaks off an attack that is still being prepared.
        if (foe === "spider") {
            if (this.spider === "warn") {
                this.spider = "idle";
                this.sp = 0.3;
            }
        } else {
            this.lx = Math.max(950, Math.min(2150, this.lx + this.face * 70));
            this.lurk = "rest";
            this.lt = 0.35;
            this.landed = false;
        }
    }

    private get warnTime() {
        return this.settings.warningTime ? 1.9 : 1.05;
    }

    private getHit(face: 1 | -1) {
        this.cut = 9;
        this.face = face;
        this.air = this.vy = 0;
        this.state = "hit";
        this.st = 0;
        const health = this.takeDamage();
        this.emit({ type: "hurt", health });
        if (health === 0) this.faint();
    }

    /** It waits, turns to her, crouches, leaps, then walks home. Jumping or keeping away both work. */
    private stepStranger(dt: number) {
        if (!this.life.stranger) return;
        this.lt += dt;
        const gap = this.x - this.lx;
        const go = (s: Game["lurk"]) => {
            this.lurk = s;
            this.lt = 0;
        };
        if (this.lurk === "wait" || this.lurk === "back") {
            if (this.lurk === "back") {
                const d = LURK.home - this.lx;
                this.lface = d > 0 ? 1 : -1;
                this.lx += Math.sign(d) * Math.min(Math.abs(d), 190 * dt);
                if (Math.abs(d) < 2) {
                    this.lface = 1;
                    go("wait");
                }
            }
            if (this.lt > 1.1 && Math.abs(gap) < LURK.notice && this.state === "free" && this.safe === 0) {
                this.lface = gap < 0 ? -1 : 1;
                go("warn");
                if (this.settings.audioCues) this.emit({ type: "warn", who: "stranger", pan: -gap / 700 });
            }
        } else if (this.lurk === "warn") {
            if (this.lt < this.warnTime * 0.7) this.lface = gap < 0 ? -1 : 1;
            if (this.lt >= this.warnTime) {
                this.landed = false;
                go("leap");
                this.emit({ type: "swipe" });
            }
        } else if (this.lurk === "leap") {
            this.lx += this.lface * LURK.speed * dt;
            if (!this.landed && this.state === "free" && this.safe === 0 && Math.abs(this.x - this.lx) < 90 && this.air < 130) {
                this.landed = true;
                this.getHit(this.lface === 1 ? -1 : 1);
            }
            if (this.lt > LURK.leap / LURK.speed || this.landed) go("rest");
        } else if (this.lt > 0.9) go("back");
    }

    private target(): number | null {
        const p = PLACES[this.place];
        const open = p.coins.filter((_, i) => !this.taken.has(`${this.place}${i}`));
        if (open.length) return open.sort((a, b) => Math.abs(a - this.x) - Math.abs(b - this.x))[0];
        const missing = (id: PlaceId) => PLACES[id].coins.some((_, i) => !this.taken.has(`${id}${i}`));
        if (this.place === "street") return missing("fence") ? WORLD_W : missing("forest") ? 0 : null;
        if (!this.coinsLeft) return null;
        return this.place === "forest" ? WORLD_W : 0;
    }

    // ---- menu previews ----

    private startDemo(d: DemoId) {
        const at: Record<DemoId, [PlaceId, number, 1 | -1]> = {
            street: ["street", 1000, 1],
            hud: ["fence", 1560, 1],
            aid: ["fence", 1180, 1],
            fall: ["fence", 1330, 1],
            zoom: ["street", 1000, 1],
            attack: ["forest", 1960, -1],
            run: ["street", 420, 1],
        };
        [this.place, this.x, this.face] = at[d];
        this.health = this.settings.healthBuffs ? 8 : 5;
        this.state = "free";
        this.st = this.safe = this.air = this.vy = 0;
        this.stamina = 1;
        this.time = 0;
        this.input = { left: false, right: false, run: false };
        this.spider = "idle";
        this.sp = 1.0;
        if (this.reduced && d === "attack") {
            // A still picture of the moment that matters.
            this.spider = "warn";
            this.sp = 0.5;
        }
        if (this.reduced && d === "fall") this.x = this.settings.fallPrevention ? 1610 : 1560;
    }

    restartDemo() {
        if (this.demo) this.startDemo(this.demo);
    }

    private runDemo(d: DemoId) {
        const t = this.time;
        if (d === "fall") {
            this.input.right = t > 0.5 && this.state === "free" && this.x < 1625;
            if (t > 3.6) this.startDemo(d);
        } else if (d === "run") {
            this.input.right = this.input.run = this.x < 2300;
            if (t > 5.2) this.startDemo(d);
        } else if (d === "attack" && t > 6.2) this.startDemo(d);
    }

    // ---- drawing ----

    draw(g: CanvasRenderingContext2D, w: number, h: number, dt: number) {
        const s = this.settings;
        const p = PLACES[this.place];
        const look: BackdropLook = s.highContrast ? "dark" : s.hudColor ? "gray" : "normal";
        const pair = s.hudColor ? COLORS[s.hudColor - 1] : null;
        // Flat colors get a dark edge, so yellow still shows against a pale wall.
        const edge = s.highContrast ? WHITE : pair ? INK : null;
        const still = this.reduced;

        const zoom = s.assistiveZoom ? 1.55 : 1;
        let vh = WORLD_H / zoom;
        let vw = (vh * w) / h;
        if (vw > WORLD_W) {
            vw = WORLD_W;
            vh = (vw * h) / w;
        }
        const k = w / vw;
        let wantX = this.x - vw / 2 + this.face * vw * 0.06;
        // Keep the spider in the picture while she is in its reach, if both fit.
        if (this.place === "forest" && this.x < REACH + 120) wantX = Math.min(wantX, Math.max(SPIDER.x - 70, this.x + 110 - vw));
        wantX = Math.max(0, Math.min(WORLD_W - vw, wantX));
        if (this.camX === null || still) this.camX = wantX;
        else this.camX += (wantX - this.camX) * Math.min(1, dt * 5);
        const camX = Math.max(0, Math.min(WORLD_W - vw, this.camX));
        const camY = Math.max(0, Math.min(WORLD_H - vh, p.ground - vh * 0.84));

        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = "#000";
        g.fillRect(0, 0, w, h);
        g.setTransform(k, 0, 0, k, -Math.round(camX * k), -Math.round(camY * k));
        g.imageSmoothingEnabled = true;
        g.drawImage(this.art.backdrop(this.place, look), 0, 0, WORLD_W, WORLD_H);
        g.imageSmoothingEnabled = false;

        if (this.place === "fence") {
            // The two lamps of the crossing signal take turns.
            if (!still && Math.floor(this.time / 0.8) % 2) g.drawImage(this.art.backdrop("signOff", look), 1080.8, 320, 240.2, 100);
            this.drawHole(g, p.hole as Hole, p.ground, look);
        }
        if (s.directionalAid && this.state === "free") this.drawAid(g, p.ground);

        if (this.place === "street") this.fading(g, "stranger", 984, () => this.drawStranger(g, this.flash.stranger ? WHITE : pair && pair.enemy, edge));
        if (this.place === "forest") this.fading(g, "spider", 960, () => this.drawSpider(g, this.flash.spider ? WHITE : pair && pair.enemy, edge));

        p.coins.forEach((cx, i) => {
            if (this.taken.has(`${this.place}${i}`)) return;
            const bob = still ? 0 : Math.round(Math.sin(this.time * 3 + i) * 2) * 3;
            this.put(g, "coin", cx - 8 * 4.6, p.ground - 190 + bob, 4.6, 1, null, s.highContrast ? WHITE : null);
        });
        this.drawGirl(g, p, pair && pair.player, edge);
        this.drawSword(g, p, !!s.highContrast);
        this.drawLife(g);
        if (this.place === "forest" && this.life.spider) this.drawTongue(g, pair && pair.enemy, edge);
        if (this.place === "forest" && this.life.spider && this.spider === "warn" && s.audioCues) {
            // The mark stays on screen even when the spider is not.
            this.put(g, "bang", Math.max(SPIDER.x + 160, camX + 30), 640 - 29 * 10, 10, 1, null, WHITE);
        }
        if (this.place === "street" && this.life.stranger && this.lurk === "warn" && s.audioCues) {
            this.put(g, "bang", Math.max(camX + 30, Math.min(camX + vw - 100, this.lx - 32)), 620 - 29 * 9, 9, 1, null, WHITE);
        }
        if (this.place === "fence" && !still) this.drawRain(g, camX, vw, look !== "normal");
        this.drawHud(g, w, h);
    }

    private put(g: CanvasRenderingContext2D, name: string, x: number, y: number, cell: number, face: 1 | -1, tint: RGB | null, edge: RGB | null) {
        const c = this.art.sprite(name, tint, edge);
        const w = c.width * cell;
        const h = c.height * cell;
        if (face === 1) g.drawImage(c, x - cell, y - cell, w, h);
        else {
            g.save();
            g.translate(x - cell + w, y - cell);
            g.scale(-1, 1);
            g.drawImage(c, 0, 0, w, h);
            g.restore();
        }
    }

    private drawGirl(g: CanvasRenderingContext2D, p: Place, tint: RGB | null, edge: RGB | null) {
        const still = this.reduced;
        let name = still ? "girl_idle0" : ["girl_idle0", "girl_idle1", "girl_idle0", "girl_idle2"][Math.floor(this.time / 0.35) % 4];
        let w = 18;
        let h = 40;
        if (this.state === "hit") {
            const t = this.st;
            [name, w, h] = t < 0.18 ? ["girl_hit0", 20, 33] : t < 0.36 ? ["girl_hit1", 30, 25] : t < 0.5 ? ["girl_hit2", 29, 20] : t < 1 ? ["girl_hit3", 29, 9] : t < 1.15 ? ["girl_hit2", 29, 20] : ["girl_hit0", 20, 33];
        } else if (this.state === "faint") {
            const t = this.st;
            [name, w, h] = t < 0.18 ? ["girl_hit0", 20, 33] : t < 0.36 ? ["girl_hit1", 30, 25] : t < 0.9 ? ["girl_hit3", 29, 9] : t < 1.4 ? ["girl_gone0", 28, 9] : ["girl_gone1", 28, 6];
        } else if (this.air > 0) name = "girl_walk0";
        else if (this.moving) name = `girl_walk${Math.floor(this.walkT * 8) % 4}`;
        if (this.safe > 0 && !still && !this.demo && Math.floor(this.time * 10) % 2) g.globalAlpha = 0.45;
        const x = this.x - (w * CELL) / 2;
        const y = p.ground - h * CELL - this.air;
        if (this.state === "fall") {
            g.save();
            g.beginPath();
            g.rect(0, 0, WORLD_W, p.ground + 22);
            g.clip();
            this.put(g, name, x, y + Math.min(1, this.st / 0.45) ** 2 * 330, CELL, this.face, tint, edge);
            g.restore();
        } else this.put(g, name, x, y, CELL, this.face, tint, edge);
        g.globalAlpha = 1;
    }

    /** A beaten enemy shakes and sinks into the ground. */
    private fading(g: CanvasRenderingContext2D, foe: Foe, ground: number, draw: () => void) {
        const t = this.gone[foe];
        if (this.life[foe] > 0) return draw();
        if (t > 1.1) return;
        g.save();
        g.beginPath();
        g.rect(0, 0, WORLD_W, ground);
        g.clip();
        g.globalAlpha = 1 - t / 1.3;
        g.translate(this.reduced ? 0 : (Math.floor(t * 24) % 2) * 8 - 4, (t / 1.1) ** 2 * 380);
        draw();
        g.restore();
    }

    private drawSword(g: CanvasRenderingContext2D, p: Place, bright: boolean) {
        if (this.cut > SWING.time || this.state !== "free") return;
        const t = this.cut / SWING.time;
        const f = this.face;
        const c = 6;
        const size = 24 * c;
        const hx = this.x + f * 34;
        const hy = p.ground - 150 - this.air;
        // The picture has its tip at the top left. Mirroring it gives the two ends of the swing.
        const sword = this.art.sprite("sword", null, bright ? WHITE : null);
        const low = t > 0.3;
        g.save();
        g.translate(hx, hy);
        g.scale(-f, low ? -1 : 1);
        g.drawImage(sword, -size + 12, -size + 12, sword.width * c, sword.height * c);
        g.restore();
        if (t < 0.15 || t > 0.8) return;
        // The path of the blade, in blocks, fading from the back
        for (let i = 0; i < 15; i++) {
            const a = -1.05 + (i / 14) * 2.0;
            if (i / 14 > t * 1.7) break;
            const thick = 1 + Math.round(Math.sin((i / 14) * Math.PI) * 3);
            g.fillStyle = i < 5 ? "rgba(255,255,255,.45)" : "#fff";
            for (let j = 0; j < thick; j++) {
                const r = 168 - j * CELL;
                g.fillRect(Math.round((hx + f * Math.cos(a) * r) / CELL) * CELL, Math.round((hy + Math.sin(a) * r) / CELL) * CELL, CELL + 0.5, CELL * 1.6);
            }
        }
    }

    /** How much fight an enemy has left, shown once it has been hit. */
    private drawLife(g: CanvasRenderingContext2D) {
        const foe: Foe | null = this.place === "forest" ? "spider" : this.place === "street" ? "stranger" : null;
        if (!foe || !this.life[foe] || this.life[foe] === LIFE[foe]) return;
        const n = LIFE[foe];
        const w = 26;
        const x = (foe === "spider" ? SPIDER.x + SPIDER.w / 2 : this.lx) - (n * w) / 2;
        const y = foe === "spider" ? SPIDER.y - 34 : 600;
        g.fillStyle = "#000";
        g.fillRect(x - 6, y - 6, n * w + 6, 26);
        for (let i = 0; i < n; i++) {
            g.fillStyle = i < this.life[foe] ? "#fff" : "#55595c";
            g.fillRect(x + i * w, y, w - 6, 14);
        }
    }

    private drawStranger(g: CanvasRenderingContext2D, tint: RGB | null, edge: RGB | null) {
        const top = 984 - 49 * CELL;
        if (this.lurk === "wait") {
            const sway = this.reduced ? 0 : (Math.floor(this.time / 0.6) % 2) * 2;
            this.put(g, "figure", this.lx - 16 * CELL, top + sway, CELL, this.lface, tint, edge);
            return;
        }
        const step = Math.floor(this.lt * 5) % 2;
        const name = this.lurk === "warn" ? "figure_crouch" : this.lurk === "leap" ? "figure_lunge" : this.lurk === "rest" ? "figure_crouch" : `figure_walk${step}`;
        const shake = this.lurk === "warn" && !this.reduced ? (Math.floor(this.lt * 24) % 2) * 5 : 0;
        const hop = this.lurk === "leap" ? Math.sin(Math.min(1, this.lt / (LURK.leap / LURK.speed)) * Math.PI) * 60 : 0;
        this.put(g, name, this.lx - (this.lface === 1 ? 20 : 24) * CELL + shake, top - hop, CELL, this.lface, tint, edge);
        if (this.lurk === "rest" && this.landed && this.lt < 0.16) {
            // Three claw marks where it connects
            for (let c = 0; c < 3; c++) for (let i = 0; i < 12; i++) {
                g.fillStyle = tint ? "#fff" : "#ffd9c7";
                g.fillRect(this.x - 60 + c * 34 + i * 5, 720 + i * 13, 9, 14);
            }
        }
    }

    private spiderFrame(): string {
        if (this.spider === "warn") {
            return `spider_warn${Math.min(3, Math.floor((this.sp / this.warnTime) * 4))}`;
        }
        if (this.spider === "hit") return `spider_hit${this.hitFrame()}`;
        return this.reduced ? "spider_idle0" : `spider_idle${Math.floor(this.time / 0.22) % 4}`;
    }

    private hitFrame() {
        let t = this.sp;
        for (let i = 0; i < HIT.length; i++) {
            if (t < HIT[i].t) return i;
            t -= HIT[i].t;
        }
        return HIT.length - 1;
    }

    private drawSpider(g: CanvasRenderingContext2D, tint: RGB | null, edge: RGB | null) {
        this.put(g, this.spiderFrame(), SPIDER.x, SPIDER.y, BIG_CELL, 1, tint, edge);
    }

    /** Carries the tongue on from the edge of the spider's picture to where it lands. */
    private drawTongue(g: CanvasRenderingContext2D, tint: RGB | null, edge: RGB | null) {
        if (this.spider !== "hit") return;
        const { r0, r1, core } = HIT[this.hitFrame()];
        const x0 = SPIDER.x + SPIDER.w - BIG_CELL;
        const w = this.tongueTo - x0;
        const y = (r: number) => SPIDER.y + r * BIG_CELL;
        const css = (c: RGB) => `rgb(${c.join(",")})`;
        const light = (c: RGB): RGB => [c[0] + (255 - c[0]) * 0.4, c[1] + (255 - c[1]) * 0.4, c[2] + (255 - c[2]) * 0.4];
        if (edge) {
            g.fillStyle = css(edge);
            g.fillRect(x0, y(r0) - BIG_CELL, w + BIG_CELL, y(r1 + 1) - y(r0) + 2 * BIG_CELL);
        }
        g.fillStyle = tint ? css(tint) : "#743246";
        g.fillRect(x0, y(r0), w - BIG_CELL, y(r1 + 1) - y(r0));
        if (r1 > r0) g.fillRect(x0, y(r0 + 1), w, y(r1) - y(r0 + 1));
        if (core !== null) {
            g.fillStyle = tint ? css(light(tint)) : "#e0aaa4";
            g.fillRect(x0, y(r0 + core), w - BIG_CELL, y(r1 + 1 - core) - y(r0 + core));
        }
    }

    private drawHole(g: CanvasRenderingContext2D, h: Hole, ground: number, look: BackdropLook) {
        const c = CELL;
        const [rim, lit] = look === "normal" ? ["#3f4468", "#b9bccd"] : look === "gray" ? ["#4c4c4c", "#c4c4c4"] : ["#202020", "#8a8a8a"];
        const rows = [14, 6, 0, 0, 4, 12];
        const top = ground - 2 * c;
        rows.forEach((inset, i) => {
            const a = h.from - 14 + inset;
            const b = h.to + 14 - inset;
            g.fillStyle = i === 0 ? lit : rim;
            g.fillRect(a - c, top + i * c, b - a + 2 * c, c + 1);
            g.fillStyle = i < 2 ? "#0e101c" : "#020403";
            if (i > 0) g.fillRect(a, top + i * c, b - a, c + 1);
        });
        if (this.settings.fallPrevention || this.settings.highContrast) {
            // Striped boards at both edges, so the drop is not told by color alone.
            for (const x of [h.from - 40, h.to + 12]) {
                for (let i = 0; i < 4; i++) {
                    g.fillStyle = i % 2 ? "#111" : "#fff";
                    g.fillRect(x + i * c, ground - 9 * c, c + 0.5, 5 * c);
                }
                g.fillStyle = "#fff";
                g.fillRect(x + 1.5 * c, ground - 4 * c, c, 4 * c);
            }
        }
    }

    private drawAid(g: CanvasRenderingContext2D, ground: number) {
        const t = this.target();
        if (t === null || (Math.abs(t - this.x) < 60)) return;
        const dir = t > this.x ? 1 : -1;
        const c = CELL * 1.3;
        const ox = this.x + dir * (this.reduced ? 0 : Math.round(Math.sin(this.time * 4)) * 5);
        const oy = ground - 40 * CELL - 90 - this.air;
        const shape = [1, 1, 1, 7, 5, 3, 1]; // column heights, tail to tip
        for (const [grow, color] of [[0.8, "#000"], [0, "#fff"]] as [number, string][]) {
            g.fillStyle = color;
            shape.forEach((n, i) => {
                const x = ox + dir * (i - 3) * c;
                const hh = (n / 2 + grow) * c;
                g.fillRect(x - (0.5 + grow) * c, oy - hh, (1 + 2 * grow) * c, hh * 2);
            });
        }
        if (this.settings.directionalAid === 2) {
            for (let x = this.x + dir * 90; (t - x) * dir > 20; x += dir * 64) {
                g.fillStyle = "#000";
                g.fillRect(x - 12, ground + 16, 24, 15);
                g.fillStyle = "#fff";
                g.fillRect(x - 8, ground + 19, 16, 9);
            }
        }
    }

    private drawRain(g: CanvasRenderingContext2D, camX: number, vw: number, gray: boolean) {
        g.fillStyle = gray ? "rgba(255,255,255,.16)" : "rgba(214,220,238,.34)";
        for (let i = 0; i < 70; i++) {
            const seed = (i * 7919) % 997;
            const speed = 1100 + (seed % 5) * 160;
            const y = ((this.time * speed + seed * 13) % 1300) - 150;
            const x = camX + ((((seed * 31.7 - y * 0.16 - camX) % (vw + 60)) + vw + 60) % (vw + 60));
            for (let j = 0; j < 4; j++) g.fillRect(x - j * 3, y + j * 20, 4, 20);
        }
    }

    private drawHud(g: CanvasRenderingContext2D, w: number, h: number) {
        const s = this.settings;
        // Follows the smaller side, but never gets too small to read. Previews show it larger.
        const k = Math.min(h / WORLD_H, w / 900) * (this.demo ? 1.6 : 1);
        const wanted = Math.max(5.2 * k, this.demo ? 0 : 2 * this.pixel) * (s.hudScale ? 1.7 : 1);
        // The panel is measured from the longest health text, so the numbers always fit.
        g.font = HUD_FONT;
        const wide = s.hudColorblind ? 83 + g.measureText("0.5/4").width + 3.5 : 84;
        const u = Math.min(wanted, (w * 0.94) / (wide + 3));
        // Clear of the screen edge, as on a TV or a handheld with rounded corners.
        g.setTransform(u, 0, 0, u, u * 3, u * 2.5);
        const run = this.stamina < 1 || this.running;
        if (s.highContrast) {
            g.fillStyle = "#000";
            g.fillRect(-3, -2.5, wide + 3, run ? 36 : 31);
        } else {
            // A soft shade keeps the hearts readable over bright signs and sky.
            const shade = g.createRadialGradient(14, 2, 4, 14, 2, 95);
            shade.addColorStop(0, "rgba(0,0,0,.6)");
            shade.addColorStop(0.55, "rgba(0,0,0,.34)");
            shade.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = shade;
            g.fillRect(-3, -2.5, 115, 102);
            g.fillStyle = "rgba(0,0,0,.55)";
            g.beginPath();
            g.arc(12.7, 13.3, 11.4, 0, 7);
            g.fill();
            if (s.hudColorblind) {
                g.fillStyle = "rgba(0,0,0,.72)";
                g.fillRect(25.6, 2, wide - 25.6, run ? 31 : 24);
            }
        }
        this.put(g, "sword", 5.2, 5.8, 0.62, 1, null, null);
        for (let i = 0; i < 4; i++) {
            const v = this.health - i * 2;
            const x = 28.7 + i * 13.7;
            if (s.hudColorblind) this.drawPlainHeart(g, x, 5, v);
            else this.put(g, v >= 2 ? "heart_full" : v === 1 ? "heart_half" : "heart_empty", x, 5, 1, 1, null, s.highContrast ? WHITE : null);
        }
        g.textBaseline = "top";
        g.font = HUD_FONT;
        const label = (t: string, x: number, y: number) => {
            g.fillStyle = "rgba(0,0,0,.75)";
            g.fillText(t, x + 0.6, y + 0.6);
            g.fillStyle = "#fff";
            g.fillText(t, x, y);
        };
        if (s.hudColorblind) label(`${this.health / 2}/4`, 83, 5.6);
        this.put(g, "coin", 28.2, 16.2, 0.58, 1, null, null);
        label(String(this.coins), 41, 17.8);
        if (this.attackKey && !this.demo) {
            g.fillStyle = "#fff";
            g.fillRect(0.6, 20, 7.4, 7);
            g.fillStyle = "#000";
            g.font = '5px "Press Start 2P", monospace';
            g.fillText(this.attackKey, 2, 21.1);
        }
        if (run) {
            g.fillStyle = "#000";
            g.fillRect(28, 27, 40, 4);
            g.fillStyle = "#fff";
            g.fillRect(29, 28, 38 * this.stamina, 2);
        }
    }

    /** Full is solid, half is half filled, lost is an outline. */
    private drawPlainHeart(g: CanvasRenderingContext2D, x: number, y: number, v: number) {
        const rows = [" ##  ## ", "########", "########", "########", " ###### ", "  ####  ", "   ##   "];
        rows.forEach((r, j) => {
            for (let i = 0; i < 8; i++) {
                if (r[i] !== "#") continue;
                const border = j === 0 || i === 0 || i === 7 || r[i - 1] !== "#" || r[i + 1] !== "#" || !rows[j + 1] || rows[j + 1][i] !== "#" || (j === 1 && (i === 3 || i === 4));
                const filled = v >= 2 || (v === 1 && i < 4);
                g.fillStyle = border ? "#fff" : filled ? "#3aa0ff" : "#000";
                g.fillRect(x + i, y + j, 1.04, 1.04);
            }
        });
    }
}
