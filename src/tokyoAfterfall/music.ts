// Background music, written as notes and played by the browser. The title has
// its own song. The places share a slower tune, so walking between them feels
// connected, and it keeps playing, muffled, while the game is paused.

export type Track = "title" | "street" | "fence" | "forest";
type Chord = { bass: number; notes: number[] };
type Song = { bpm: number; chords: Chord[]; lead: (number | null)[][]; arp: boolean; drums: boolean; lift: number };

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const _ = null;

// Am9, Fmaj7, Cmaj7, G6, with two bars of ending.
const CALM: Chord[] = [
    { bass: 45, notes: [60, 64, 67, 71] },
    { bass: 41, notes: [60, 64, 65, 69] },
    { bass: 48, notes: [59, 64, 67, 71] },
    { bass: 43, notes: [59, 62, 64, 67] },
    { bass: 45, notes: [60, 64, 67, 71] },
    { bass: 41, notes: [57, 60, 64, 69] },
    { bass: 38, notes: [57, 60, 65, 69] },
    { bass: 40, notes: [56, 59, 62, 64] },
];
// The ruins move by half steps and never settle.
const UNEASY: Chord[] = [
    { bass: 38, notes: [57, 62, 65] },
    { bass: 38, notes: [58, 62, 65] },
    { bass: 39, notes: [55, 58, 63] },
    { bass: 37, notes: [56, 61, 64] },
];

// The title song: brighter and quicker, in D, for a city at night.
const NIGHT: Chord[] = [
    { bass: 43, notes: [59, 62, 66, 69] },
    { bass: 45, notes: [61, 64, 67, 69] },
    { bass: 42, notes: [57, 61, 64, 69] },
    { bass: 47, notes: [59, 62, 66, 69] },
    { bass: 43, notes: [59, 62, 66, 71] },
    { bass: 45, notes: [57, 61, 64, 67] },
    { bass: 38, notes: [57, 61, 62, 66] },
    { bass: 38, notes: [57, 62, 64, 66] },
];
const NIGHT_TUNE: (number | null)[][] = [
    [78, _, 76, 74, _, 76, _, 74],
    [73, _, _, 69, _, _, 71, 73],
    [74, _, 73, 71, _, 69, _, 66],
    [71, _, _, _, _, _, 69, 71],
    [74, _, 76, 78, _, 81, _, 78],
    [76, _, _, 73, _, _, 74, 76],
    [78, _, _, _, 74, _, 69, _],
    [_, _, _, _, _, _, 74, 76],
];

// One entry per eighth note.
const TUNE: (number | null)[][] = [
    [76, _, _, 74, 72, _, 71, _],
    [72, _, _, _, 69, _, _, _],
    [71, _, _, 72, 74, _, 79, _],
    [74, _, _, _, _, _, _, _],
    [76, _, _, 79, 81, _, 79, _],
    [76, _, _, 72, 69, _, _, _],
    [69, _, 72, _, 74, _, 76, _],
    [71, _, _, _, _, _, _, _],
];
const SPARSE: (number | null)[][] = [[76, _, _, _, _, _, _, _], [_], [71, _, _, _, 74, _, _, _], [_], [72, _, _, _, _, _, _, _], [_], [69, _, _, _, _, _, 72, _], [_]];

const SONGS: Record<Track, Song> = {
    title: { bpm: 96, chords: NIGHT, lead: NIGHT_TUNE, arp: true, drums: true, lift: 0.85 },
    street: { bpm: 84, chords: CALM, lead: TUNE, arp: true, drums: true, lift: 0.8 },
    fence: { bpm: 70, chords: CALM, lead: SPARSE, arp: true, drums: false, lift: 0.85 },
    forest: { bpm: 66, chords: UNEASY, lead: [[_]], arp: false, drums: true, lift: 1 },
};

export class Music {
    private bus: GainNode;
    private echo: DelayNode;
    private tone: BiquadFilterNode;
    private group: GainNode | null = null;
    private track: Track | null = null;
    private bar = 0;
    private next = 0;
    private timer = 0;

    constructor(private ctx: BaseAudioContext, out: AudioNode) {
        this.bus = ctx.createGain();
        this.tone = ctx.createBiquadFilter();
        this.tone.type = "lowpass";
        this.tone.frequency.value = 9000;
        this.bus.connect(this.tone).connect(out);
        this.echo = ctx.createDelay(1);
        this.echo.delayTime.value = 0.36;
        const back = ctx.createGain();
        back.gain.value = 0.34;
        this.echo.connect(back).connect(this.echo);
        back.connect(this.bus);
    }

    play(track: Track | null) {
        if (track === this.track) return;
        this.track = track;
        const old = this.group;
        if (old) {
            old.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35);
            window.setTimeout(() => old.disconnect(), 2500);
            this.group = null;
        }
        window.clearInterval(this.timer);
        if (!track) return;
        this.start(track, this.ctx.currentTime + 0.15);
        this.timer = window.setInterval(() => {
            // A tab left in the background can fall behind: start again from now.
            if (this.next < this.ctx.currentTime - 1) this.next = this.ctx.currentTime + 0.1;
            while (this.track && this.next < this.ctx.currentTime + 1.2) this.writeBar(this.track);
        }, 250);
    }

    start(track: Track, at: number) {
        this.track = track;
        this.bar = 0;
        this.next = at;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(SONGS[track].lift, at + 1.2);
        g.connect(this.bus);
        this.group = g;
        this.writeBar(track);
    }

    setLevel(v: number) {
        this.bus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
    }

    /** As if heard through a wall, while the game is paused. */
    muffle(on: boolean) {
        this.tone.frequency.setTargetAtTime(on ? 520 : 9000, this.ctx.currentTime, 0.12);
    }

    /** Steps back while a warning sounds, so the cue is never masked. */
    duck(level: number) {
        const t = this.ctx.currentTime;
        this.bus.gain.cancelScheduledValues(t);
        this.bus.gain.setTargetAtTime(level * 0.2, t, 0.03);
        this.bus.gain.setTargetAtTime(level, t + 0.9, 0.35);
    }

    writeBar(track: Track) {
        const s = SONGS[track];
        const beat = 60 / s.bpm;
        const t = this.next;
        const c = s.chords[this.bar % s.chords.length];
        const forest = track === "forest";
        // Pad and bass
        c.notes.forEach((n, i) => this.note("triangle", n - (forest ? 12 : 0), t, beat * 4.1, forest ? 0.05 : 0.032, 0.5, 700 + i * 60));
        this.note("triangle", c.bass - 12 + (forest ? 0 : 12), t, beat * 2.6, 0.13, 0.02, 420);
        if (!forest) this.note("triangle", c.bass, t + beat * 2.5, beat * 1.3, 0.09, 0.02, 420);
        // Broken chord, like a small music box
        if (s.arp) {
            const order = [0, 1, 2, 3, 2, 1, 2, 3];
            order.forEach((k, i) => this.note("square", c.notes[k % c.notes.length] + 12, t + i * beat * 0.5, beat * 0.42, 0.014, 0.004, 1500, true));
        } else if (this.bar % 2 === 0) {
            this.note("sine", c.notes[2] + 24, t + beat * 1.5, beat * 1.6, 0.03, 0.2, 3000, true);
            this.note("sine", c.notes[1] + 23, t + beat * 3, beat * 1.4, 0.022, 0.2, 3000, true);
        }
        // The tune rests every other time round
        const bars = s.chords.length;
        const round = Math.floor(this.bar / bars);
        if (round % 2 === 0 || track === "title") {
            s.lead[this.bar % s.lead.length].forEach((n, i) => {
                if (n !== null) this.note("square", n, t + i * beat * 0.5, beat * 1.3, 0.03, 0.015, 1900, true);
            });
        }
        if (s.drums) {
            const hits = forest ? [0, 0.35] : track === "title" ? [0, 1.5, 2] : [0, 2];
            hits.forEach((b) => this.thump(t + b * beat, forest ? 0.2 : 0.12));
        }
        this.bar++;
        this.next = t + beat * 4;
    }

    private note(type: OscillatorType, midi: number, at: number, len: number, vol: number, attack: number, cut: number, wet = false) {
        if (!this.group) return;
        const o = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        o.type = type;
        o.frequency.value = hz(midi);
        f.type = "lowpass";
        f.frequency.value = cut;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(vol, at + attack);
        g.gain.setTargetAtTime(0.0001, at + Math.max(attack, len * 0.45), len * 0.22);
        o.connect(f).connect(g).connect(this.group);
        if (wet) g.connect(this.echo);
        o.start(at);
        o.stop(at + len * 1.6);
    }

    private thump(at: number, vol: number) {
        if (!this.group) return;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.frequency.setValueAtTime(95, at);
        o.frequency.exponentialRampToValueAtTime(42, at + 0.12);
        g.gain.setValueAtTime(vol, at);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
        o.connect(g).connect(this.group);
        o.start(at);
        o.stop(at + 0.25);
    }
}
