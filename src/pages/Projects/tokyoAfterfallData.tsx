import React from "react";
import type { ProjectCaseStudyData } from "./projectCaseStudyTypes.ts";

const SCREENS = "/images/tokyoAfterfallHifis";

const tokyoAfterfallData: ProjectCaseStudyData = {
    accentColor: {
        primary: "#B83A42",
        background: "#faeaeb",
    },

    hero: {
        title: "Tokyo Afterfall",
        tagline: (
            <>
                A{" "}
                <span className="csHighlight">
                    UI/UX case study on making a handheld game playable for people with low vision and
                    color blindness
                </span>
                , from research to an interactive prototype.
            </>
        ),
        dates: "Nov 2025 – Dec 2025",
        role: "Product Designer: UX Research · UI Design · Prototyping",
        videoSrc: "/images/TokyoAfterfallColorAdjustment.mp4",
        videoLabel: "Accessibility features in play",
    },

    sections: [
        {
            id: "overview",
            title: "At a glance",
            blocks: [
                {
                    type: "text",
                    text: "Tokyo Afterfall is a concept for a 2D Nintendo Switch game about a young girl exploring an abandoned Tokyo. I designed its accessibility settings: a high-contrast mode, a larger heads-up display (HUD) and audio cues in combat.",
                },
                {
                    type: "facts",
                    items: [
                        { label: "My role", value: "Research, information architecture, UI and prototype" },
                        { label: "Type", value: "Concept and case study, not a released game" },
                        { label: "Timeline", value: "2 months" },
                        { label: "Research", value: "4 player interviews, secondary research, competitor analysis" },
                        { label: "Tools", value: "Figma" },
                        { label: "Delivered", value: "Menu architecture, high-fidelity screens, interactive prototype" },
                    ],
                },
            ],
        },
        {
            id: "challenge",
            title: "The challenge",
            blocks: [
                {
                    type: "text",
                    text: "Many of the Switch's top-selling games offer few accessibility options, and the console's own accessibility settings do not carry over into individual games. Players with low vision or color blindness are left without the visual and audio feedback they need.",
                },
                {
                    type: "quote",
                    label: "How might we",
                    text: "Design a handheld game that reduces cognitive overload, has a scalable UI, and uses audio feedback to improve play for people with low vision and color blindness?",
                },
            ],
        },
        {
            id: "research",
            title: "Research and insights",
            navLabel: "Research",
            blocks: [
                {
                    type: "cards",
                    items: [
                        {
                            title: "Player interviews",
                            desc: "Informal interviews with four visually impaired players about what gets in their way.",
                        },
                        {
                            title: "Secondary research",
                            desc: "Videos and articles by visually impaired gamers, including Seren Jaye and James Rath.",
                        },
                        {
                            title: "Competitor analysis",
                            desc: "A review of the Nintendo Switch itself and the accessibility options in its top-selling games.",
                        },
                    ],
                },
                {
                    type: "text",
                    text: "Three problems kept coming up, and each one led to a feature.",
                },
                {
                    type: "breakdown",
                    items: [
                        {
                            title: "Cognitive overload",
                            parts: [
                                { label: "What I found", text: "Players were overwhelmed by how much is on screen during active play." },
                                { label: "What I designed", text: "A high-contrast mode that mutes the scene and highlights only characters." },
                            ],
                        },
                        {
                            title: "UI that does not scale",
                            parts: [
                                { label: "What I found", text: "Health, weapon and currency are hard to read at handheld size." },
                                { label: "What I designed", text: "A HUD that players can enlarge from the menu." },
                            ],
                        },
                        {
                            title: "No audio feedback",
                            parts: [
                                { label: "What I found", text: "Visual warnings are hard to process in time-sensitive moments." },
                                { label: "What I designed", text: "A sound and a large on-screen alert before an enemy attacks." },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "persona",
            title: "Who I designed for",
            navLabel: "Persona",
            blocks: [
                {
                    type: "persona",
                    name: "Malcolm Thompson",
                    imageSrc: "/images/tokyoAfterfallPersona.webp",
                    synopsis: [
                        { icon: "📍", text: "Seattle, WA · University of Washington student" },
                        { icon: "🎮", text: "Active gamer with strong astigmatism and protanopia (a form of color blindness)" },
                    ],
                    goals: ["Play a Switch game with built-in accessibility features that fit his vision."],
                    painPoints: [
                        "Overwhelmed by the amount of visual information during active gameplay.",
                        "Cannot process visual feedback quickly enough in time-sensitive moments.",
                        "Switch system accessibility settings do not carry over into individual games.",
                    ],
                },
            ],
        },
        {
            id: "solution",
            title: "The solution",
            blocks: [
                {
                    type: "text",
                    text: (
                        <>
                            <b>High-contrast mode.</b> The world turns grayscale while the player and enemies
                            take bright primary colors. Two color pairs, red and blue or green and yellow, let
                            players with different types of color blindness pick what they can tell apart.
                        </>
                    ),
                },
                {
                    type: "images",
                    layout: "mosaic",
                    images: [
                        { src: `${SCREENS}/Menu-9.png`, alt: "Visual Assists menu with HUD Color off and a full-color preview", caption: "Off: characters blend into the scene" },
                        { src: `${SCREENS}/Menu-6.png`, alt: "Visual Assists menu with HUD Color on setting 1 and a grayscale preview with red and blue characters", caption: "Setting 1: red and blue" },
                        { src: `${SCREENS}/Menu-7.png`, alt: "Visual Assists menu with HUD Color on setting 2 and a grayscale preview with green and yellow characters", caption: "Setting 2: green and yellow" },
                    ],
                },
                {
                    type: "text",
                    text: (
                        <>
                            <b>Scalable HUD.</b> Players can enlarge their weapon, health and currency so the
                            essentials stay readable on a small screen.
                        </>
                    ),
                },
                {
                    type: "images",
                    layout: "pair",
                    images: [
                        { src: `${SCREENS}/Menu-8.png`, alt: "Visual Assists menu with HUD Scale off and a small heads-up display in the preview", caption: "Off: standard HUD" },
                        { src: `${SCREENS}/Menu-4.png`, alt: "Visual Assists menu with HUD Scale on and an enlarged heads-up display in the preview", caption: "On: enlarged HUD" },
                    ],
                },
                {
                    type: "text",
                    text: (
                        <>
                            <b>Audio cues.</b> A sound plays before an enemy attacks, paired with a large visual
                            alert, so players can react without relying on sight alone.
                        </>
                    ),
                },
                {
                    type: "images",
                    layout: "single",
                    images: [
                        { src: `${SCREENS}/Menu-5.png`, alt: "Combat Accessibility menu with Audio Cues on and a combat preview", caption: "A preview beside the setting shows what it does before the player uses it" },
                    ],
                },
            ],
        },
        {
            id: "design-process",
            title: "Structure and prototype",
            blocks: [
                {
                    type: "text",
                    text: "Accessibility settings only help if people can find them. I gave them their own place in Options and grouped them by what the player is trying to do, then built the screens and prototype on that structure.",
                },
                {
                    type: "rows",
                    items: [
                        { title: "Visual Assists", desc: "HUD color, HUD scale, color-blind mode and high-contrast display." },
                        { title: "Navigational Assists", desc: "Directional aid, fall prevention and assistive zoom." },
                        { title: "Combat Accessibility", desc: "Audio cues, health buffs and stamina buffs." },
                    ],
                },
                {
                    type: "images",
                    label: "More high-fidelity screens",
                    layout: "mosaic",
                    images: [
                        { src: `${SCREENS}/Menu.png`, alt: "Main menu with Story, New Game, Load Game, Options and Extras" },
                        { src: `${SCREENS}/Menu-2.png`, alt: "Options menu open on Accessibility" },
                        { src: `${SCREENS}/Menu-3.png`, alt: "Navigational Assists settings" },
                    ],
                },
                {
                    type: "embed",
                    label: "Partial design walkthrough",
                    title: "Tokyo Afterfall design walkthrough",
                    shape: "video",
                    url: "https://www.youtube.com/embed/KDChzTR9Hcc?autoplay=1&mute=1&loop=1&playlist=KDChzTR9Hcc",
                },
            ],
        },
        {
            id: "learnings",
            title: "What I learned",
            blocks: [
                {
                    type: "cards",
                    items: [
                        {
                            title: "Visual impairment is a spectrum",
                            desc: "I started out treating it as one condition. Research showed it spans color blindness, low vision and light sensitivity, so I designed options rather than one fixed mode.",
                        },
                        {
                            title: "Access can change the art",
                            desc: "High contrast alters the whole look of the game. Making it a setting keeps the atmosphere for some players and legibility for others.",
                        },
                        {
                            title: "The platform will not do it for you",
                            desc: "System settings stop at the edge of each game, so accessibility has to be designed into the product itself.",
                        },
                    ],
                },
                {
                    type: "quote",
                    label: "Where this shows up in my code",
                    text: "In PadPal, the app I design and build, tap targets are at least 44px, swipes also work with buttons and a keyboard, and animations respect reduced-motion settings.",
                },
            ],
        },
        {
            id: "next-steps",
            title: "What I'd do next",
            blocks: [
                {
                    type: "rows",
                    items: [
                        { title: "Talk to more players", desc: "Interview people with a wider range of visual impairments, since four interviews cannot cover the whole spectrum." },
                        { title: "Add text-to-speech", desc: "Read menus and in-game text aloud, so help does not stop when combat does." },
                        { title: "Go beyond vision", desc: "Add assistive features for players who are deaf or hard of hearing." },
                    ],
                },
            ],
        },
    ],
};

export default tokyoAfterfallData;
