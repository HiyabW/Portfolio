import type { ReactNode } from "react";

export type HeroButton = {
    label: string;
    url: string;
    primary?: boolean;
};

export type HeroData = {
    title: string;
    tagline: ReactNode;
    dates: string;
    role: string;
    videoSrc?: string;
    videoLabel?: string;
    buttons?: HeroButton[];
};

export type ImageItem = {
    src: string;
    alt: string;
    caption?: string;
};

/** Plain paragraphs. */
export type TextBlock = { type: "text"; text: ReactNode };

/** Label and value pairs a recruiter can scan in a few seconds. */
export type FactsBlock = { type: "facts"; items: Array<{ label: string; value: string }> };

/** Large figures with a short explanation under each. */
export type StatsBlock = { type: "stats"; items: Array<{ value: string; label: string }> };

/** Numbered phases of work, each with what came out of it. */
export type StepsBlock = {
    type: "steps";
    items: Array<{ title: string; desc: string; outputs?: string[] }>;
};

/** Title on the left, description on the right. */
export type RowsBlock = { type: "rows"; items: Array<{ title: string; desc: string }> };

/** Stacked cards with a title and a paragraph. */
export type CardsBlock = { type: "cards"; items: Array<{ title: string; desc: string }> };

/** One sentence set apart from the text around it. */
export type QuoteBlock = { type: "quote"; label: string; text: string };

/** Cards made of the same labelled parts, such as Choice / Why / Trade-off. */
export type BreakdownBlock = {
    type: "breakdown";
    items: Array<{ title: string; parts: Array<{ label: string; text: string }> }>;
};

/** A diagram drawn as labelled layers, top to bottom. */
export type LayersBlock = {
    type: "layers";
    label: string;
    layers: Array<{
        title: string;
        nodes: Array<{ name: string; desc: string }>;
        /** What passes from this layer to the next one. */
        link?: string;
    }>;
};

/** Images in a grid. Each opens in a full-screen viewer. */
export type ImagesBlock = {
    type: "images";
    label?: string;
    layout: "phones" | "pair" | "mosaic" | "single";
    images: ImageItem[];
};

export type VideoBlock = { type: "video"; label: string; src: string };

export type EmbedBlock = {
    type: "embed";
    label: string;
    title: string;
    url: string;
    shape: "video" | "prototype";
};

export type PersonaBlock = {
    type: "persona";
    imageSrc: string;
    name: string;
    synopsis: Array<{ icon: string; text: string }>;
    goals: string[];
    painPoints: string[];
};

export type CaseStudyBlock =
    | TextBlock
    | FactsBlock
    | StatsBlock
    | StepsBlock
    | RowsBlock
    | CardsBlock
    | QuoteBlock
    | BreakdownBlock
    | LayersBlock
    | ImagesBlock
    | VideoBlock
    | EmbedBlock
    | PersonaBlock;

export type CaseStudySection = {
    /** Used as the anchor, so it has to be unique on the page. */
    id: string;
    /** Heading on the page. */
    title: string;
    /** Shorter name for the side navigation. Defaults to `title`. */
    navLabel?: string;
    blocks: CaseStudyBlock[];
};

export type AccentColor = {
    /** Primary accent, used for navigation links, highlight text and outlines */
    primary: string;
    /** Subtle tint, used for card and list-item backgrounds */
    background: string;
};

export type ProjectCaseStudyData = {
    /**
     * Optional theme accent. Defaults to the blue PadPal palette when omitted.
     * Override per-project to give each case study its own color identity.
     */
    accentColor?: AccentColor;
    hero: HeroData;
    /** Shown in this order. Each project picks its own sections. */
    sections: CaseStudySection[];
};
