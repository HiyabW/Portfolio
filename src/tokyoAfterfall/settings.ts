// Every option in the menus, in one place. The menus, the previews and the
// live scene all read the same Settings object.

export type Settings = {
    hudColor: 0 | 1 | 2;
    hudScale: 0 | 1;
    hudColorblind: 0 | 1;
    highContrast: 0 | 1;
    directionalAid: 0 | 1 | 2;
    fallPrevention: 0 | 1;
    assistiveZoom: 0 | 1;
    audioCues: 0 | 1;
    healthBuffs: 0 | 1;
    staminaBuffs: 0 | 1;
    warningTime: 0 | 1;
    motion: 0 | 1 | 2;
    /** 0 shows the game inside the Switch, 1 fills the window. */
    view: 0 | 1;
    volume: 0 | 1 | 2 | 3;
    ambience: 0 | 1;
    music: 0 | 1 | 2 | 3;
};

export type SettingKey = keyof Settings;

export const DEFAULTS: Settings = {
    hudColor: 0,
    hudScale: 0,
    hudColorblind: 0,
    highContrast: 0,
    directionalAid: 0,
    fallPrevention: 0,
    assistiveZoom: 0,
    audioCues: 0,
    healthBuffs: 0,
    staminaBuffs: 0,
    warningTime: 0,
    motion: 0,
    view: 0,
    volume: 2,
    ambience: 1,
    music: 2,
};

const ON_OFF = ["Off", "On"];

export type DemoId = "street" | "hud" | "aid" | "fall" | "zoom" | "attack" | "run";

export type Option = {
    key: SettingKey;
    label: string;
    values: string[];
    help: string;
    demo?: DemoId;
};

export type Page = { id: string; title: string; options: Option[] };
export type Category = { id: string; title: string; pages: Page[] };

export const VISUAL: Page = {
    id: "visual",
    title: "Visual Assists",
    options: [
        { key: "hudColor", label: "Character Colors", values: ["Off", "Red / Blue", "Yellow / Blue"], demo: "street", help: "Gives the player and enemies clear colors, and turns the world gray" },
        { key: "hudScale", label: "HUD Size", values: ["Normal", "Large"], demo: "hud", help: "Changes the size of health, coins and weapon" },
        { key: "hudColorblind", label: "Colorblind HUD", values: ON_OFF, demo: "hud", help: "Shows health by shape and number, not only by color" },
        { key: "highContrast", label: "High Contrast", values: ON_OFF, demo: "street", help: "Darkens the world and outlines characters, coins and hazards" },
    ],
};

export const NAVIGATION: Page = {
    id: "navigation",
    title: "Navigational Assists",
    options: [
        { key: "directionalAid", label: "Directional Aid", values: ["Off", "Arrow", "Arrow + Path"], demo: "aid", help: "An arrow points to the next coin. The path adds a trail and a sound" },
        { key: "fallPrevention", label: "Fall Prevention", values: ON_OFF, demo: "fall", help: "Stops the player at the edge of a drop. Jumping still works" },
        { key: "assistiveZoom", label: "Assistive Zoom", values: ON_OFF, demo: "zoom", help: "Moves the camera closer to the player" },
    ],
};

export const COMBAT: Page = {
    id: "combat",
    title: "Combat Accessibility",
    options: [
        { key: "audioCues", label: "Audio Cues", values: ON_OFF, demo: "attack", help: "Alerts player of incoming attacks with a sound and a large red mark" },
        { key: "healthBuffs", label: "Health Buffs", values: ON_OFF, demo: "attack", help: "Starts with full health, and each hit costs half as much" },
        { key: "staminaBuffs", label: "Stamina Buffs", values: ON_OFF, demo: "run", help: "Running never tires the player" },
    ],
};

export const CATEGORIES: Category[] = [
    {
        id: "gameplay",
        title: "Gameplay",
        pages: [{
            id: "gameplay-main",
            title: "Gameplay",
            options: [
                { key: "warningTime", label: "Warning Time", values: ["Normal", "Longer"], demo: "attack", help: "Gives more time between an enemy's warning and its attack" },
                ...NAVIGATION.options.slice(0, 2),
            ],
        }],
    },
    { id: "controls", title: "Controls", pages: [{ id: "controls-main", title: "Controls", options: [] }] },
    {
        id: "display",
        title: "Display",
        pages: [{
            id: "display-main",
            title: "Display",
            options: [
                { key: "view", label: "Screen", values: ["Switch", "Full Window"], help: "Plays inside the Switch, or fills the window for larger text. F changes it at any time" },
                VISUAL.options[1],
                NAVIGATION.options[2],
                { key: "motion", label: "Motion", values: ["Match Device", "Reduced", "Full"], demo: "hud", help: "Reduced turns off rain, swaying and camera drift" },
            ],
        }],
    },
    {
        id: "audio",
        title: "Audio",
        pages: [{
            id: "audio-main",
            title: "Audio",
            options: [
                { key: "volume", label: "Volume", values: ["Mute", "Low", "Medium", "High"], help: "Sets the volume of every sound" },
                { key: "music", label: "Music", values: ["Off", "Low", "Medium", "High"], help: "Sets the music on its own. It always drops when a warning sounds" },
                { key: "ambience", label: "Rain and Wind", values: ON_OFF, help: "Turns background sound off so the cues stand out" },
            ],
        }],
    },
    {
        id: "accessibility",
        title: "Accessibility",
        pages: [{ id: "presets", title: "Accessibility Presets", options: [] }, VISUAL, NAVIGATION, COMBAT],
    },
];

export const PRESETS: { id: string; title: string; help: string; demo: DemoId; values: Partial<Settings> }[] = [
    { id: "low-vision", title: "Low Vision", demo: "street", help: "Gray world, bright outlined characters, large HUD, closer camera and audio cues", values: { hudColor: 1, hudScale: 1, highContrast: 1, assistiveZoom: 1, audioCues: 1 } },
    { id: "color-blindness", title: "Color Blindness", demo: "street", help: "Red and blue characters on a gray world, and health shown by shape and number", values: { hudColor: 1, hudColorblind: 1, audioCues: 1 } },
    { id: "less-at-once", title: "Less at Once", demo: "attack", help: "A quieter scene, a clear next step, and longer warnings before attacks", values: { hudColor: 1, directionalAid: 1, fallPrevention: 1, audioCues: 1, warningTime: 1, ambience: 0, music: 1 } },
];

const ACCESS_KEYS = [...VISUAL.options, ...NAVIGATION.options, ...COMBAT.options].map((o) => o.key);

/** A preset starts from the defaults, but leaves volume and motion alone. */
export function applyPreset(current: Settings, values: Partial<Settings>): Settings {
    const next = { ...current, warningTime: DEFAULTS.warningTime, ambience: DEFAULTS.ambience, music: DEFAULTS.music };
    for (const k of ACCESS_KEYS) (next as Record<SettingKey, number>)[k] = DEFAULTS[k];
    return { ...next, ...values };
}

export function presetIsOn(current: Settings, values: Partial<Settings>): boolean {
    const want = applyPreset(current, values);
    return (Object.keys(want) as SettingKey[]).every((k) => want[k] === current[k]);
}

const STORE = "tokyo-afterfall-settings";

export function loadSettings(): Settings {
    const out = { ...DEFAULTS };
    try {
        const saved = JSON.parse(localStorage.getItem(STORE) || "{}");
        for (const k of Object.keys(out) as SettingKey[]) {
            const v = saved[k];
            const max = MAX[k];
            if (Number.isInteger(v) && v >= 0 && v <= max) (out as Record<SettingKey, number>)[k] = v;
        }
    } catch {
        // Storage can be blocked. The defaults are fine.
    }
    return out;
}

export function saveSettings(s: Settings) {
    try {
        localStorage.setItem(STORE, JSON.stringify(s));
    } catch {
        // Nothing to do: the settings still work for this visit.
    }
}

const MAX = Object.fromEntries(
    CATEGORIES.flatMap((c) => c.pages).flatMap((p) => p.options).map((o) => [o.key, o.values.length - 1]),
) as Record<SettingKey, number>;
