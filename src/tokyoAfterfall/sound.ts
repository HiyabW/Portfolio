// All sound is made in the browser, so there are no audio files to load.
import type { Settings } from "./settings.ts";
import { Music, Track } from "./music.ts";

const LEVEL = [0, 0.3, 0.65, 1];
const MUSIC = [0, 0.5, 1, 1.5];

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export class Sound {
    private ctx: AudioContext | null = null;
    private out: GainNode | null = null;
    private amb: GainNode | null = null;
    private filter: BiquadFilterNode | null = null;
    private place: string | null = null;
    private music: Music | null = null;
    private track: Track | null = null;
    private muffled = false;
    private settings: Settings | null = null;

    /** Called on load, and again on the first press, since most browsers wait for one. */
    wake() {
        if (!this.ctx) {
            const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (!Ctor) return;
            const ctx = new Ctor();
            this.ctx = ctx;
            this.out = ctx.createGain();
            // Keeps loud moments from crackling when several sounds overlap.
            const limit = ctx.createDynamicsCompressor();
            this.out.connect(limit).connect(ctx.destination);
            this.music = new Music(ctx, this.out);
            const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
            const d = noise.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
            const src = ctx.createBufferSource();
            src.buffer = noise;
            src.loop = true;
            this.filter = ctx.createBiquadFilter();
            this.filter.type = "lowpass";
            this.amb = ctx.createGain();
            this.amb.gain.value = 0;
            src.connect(this.filter).connect(this.amb).connect(this.out);
            src.start();
            this.refresh();
        }
        if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    }

    /** Silence while the tab is hidden. */
    rest(on: boolean) {
        if (!this.ctx) return;
        (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => {});
    }

    apply(s: Settings) {
        this.settings = s;
        this.refresh();
    }

    /** Rain at the fence, a low wind elsewhere, and silence in the menus. */
    ambience(place: string | null) {
        this.place = place;
        this.refresh();
    }

    /** One tune for the menus, and one for each place. */
    song(track: Track | null, muffled = false) {
        this.track = track;
        this.muffled = muffled;
        this.refresh();
    }

    private refresh() {
        if (!this.ctx || !this.out || !this.amb || !this.filter || !this.settings) return;
        const t = this.ctx.currentTime;
        this.out.gain.setTargetAtTime(LEVEL[this.settings.volume], t, 0.05);
        this.filter.frequency.setTargetAtTime(this.place === "fence" ? 2600 : 380, t, 0.2);
        const level = this.place && this.settings.ambience ? (this.place === "fence" ? 0.05 : 0.07) : 0;
        this.amb.gain.setTargetAtTime(level, t, 0.3);
        this.music?.setLevel(MUSIC[this.settings.music]);
        this.music?.muffle(this.muffled);
        this.music?.play(this.settings.music && this.settings.volume ? this.track : null);
    }

    private tone(type: OscillatorType, from: number, to: number, at: number, len: number, vol: number, pan = 0) {
        const ctx = this.ctx;
        if (!ctx || !this.out || ctx.state !== "running") return;
        const t = ctx.currentTime + at;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(from, t);
        o.frequency.exponentialRampToValueAtTime(to, t + len);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        let tail: AudioNode = o.connect(g);
        if (ctx.createStereoPanner) {
            const p = ctx.createStereoPanner();
            p.pan.value = Math.max(-1, Math.min(1, pan));
            tail = tail.connect(p);
        }
        tail.connect(this.out);
        o.start(t);
        o.stop(t + len + 0.05);
    }

    /** The attack warning: two rising notes, panned to the side the enemy is on. */
    cue(pan = 0) {
        this.music?.duck(MUSIC[this.settings?.music ?? 0]);
        this.tone("square", 587, 587, 0, 0.13, 0.22, pan);
        this.tone("square", 880, 880, 0.15, 0.13, 0.22, pan);
        this.tone("square", 1175, 1175, 0.3, 0.22, 0.24, pan);
    }
    /** A rising run and a held chord, when a new game starts. */
    begin() {
        [57, 64, 69, 72, 76, 81].forEach((n, i) => this.tone("square", hz(n), hz(n), i * 0.085, 0.3, 0.07));
        [57, 64, 72, 76].forEach((n) => this.tone("triangle", hz(n), hz(n), 0.55, 1.5, 0.09));
        this.tone("sine", 110, 40, 0.55, 0.7, 0.25);
    }
    /** Two soft notes, when a place is loaded. */
    loaded() {
        [[64, 0], [71, 0.13], [76, 0.26]].forEach(([n, t]) => this.tone("triangle", hz(n), hz(n), t, 0.5, 0.16));
    }
    swing() { this.tone("sawtooth", 1500, 300, 0, 0.1, 0.07); }
    clang() {
        this.tone("square", 1300, 900, 0, 0.06, 0.09);
        this.tone("sawtooth", 300, 90, 0, 0.16, 0.16);
    }
    beaten() {
        this.tone("sawtooth", 260, 35, 0, 0.9, 0.18);
        [69, 72, 76].forEach((n, i) => this.tone("triangle", hz(n), hz(n), 0.5 + i * 0.1, 0.5, 0.14));
    }
    swipe() {
        this.tone("sawtooth", 760, 120, 0, 0.16, 0.14);
        this.tone("square", 90, 50, 0.02, 0.2, 0.14);
    }
    faint() { [69, 65, 62, 57].forEach((n, i) => this.tone("square", hz(n), hz(n) * 0.98, i * 0.2, 0.35, 0.08)); }
    done() { [72, 76, 79, 84, 88].forEach((n, i) => this.tone("square", hz(n), hz(n), i * 0.11, 0.35, 0.08)); }
    step() { this.tone("triangle", 120, 70, 0, 0.05, 0.09); }
    strike() { this.tone("sawtooth", 420, 70, 0, 0.28, 0.2); }
    hurt() { this.tone("square", 220, 80, 0, 0.3, 0.16); }
    fall() { this.tone("triangle", 600, 90, 0, 0.55, 0.3); }
    jump() { this.tone("triangle", 260, 520, 0, 0.14, 0.18); }
    coin() {
        this.tone("square", 988, 988, 0, 0.07, 0.1);
        this.tone("square", 1319, 1319, 0.07, 0.25, 0.1);
    }
    ping(pan: number) { this.tone("sine", 740, 740, 0, 0.3, 0.2, pan); }
    move() { this.tone("square", 440, 440, 0, 0.03, 0.04); }
    select() { this.tone("square", 560, 700, 0, 0.07, 0.06); }
}
