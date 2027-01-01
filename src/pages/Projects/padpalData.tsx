import React from "react";
import type { ProjectCaseStudyData } from "./projectCaseStudyTypes.ts";

const padpalData: ProjectCaseStudyData = {
    hero: {
        title: "PadPal",
        tagline: (
            <>
                A{" "}
                <span className="csHighlight">roommate and room-finding app for Los Angeles</span>{" "}
                that I took from a blank page to a live beta: requirements, design, full-stack build and
                launch.
            </>
        ),
        dates: "Nov 2024 – Present",
        role: "Full-Stack Developer · Product Designer",
        videoSrc: "/images/1.mp4",
        videoLabel: "App preview",
        buttons: [{ label: "Open PadPal", url: "https://padpal.app", primary: true }],
    },

    sections: [
        {
            id: "overview",
            title: "At a glance",
            blocks: [
                {
                    type: "text",
                    text: "Finding a roommate in Los Angeles means stale posts, thin filters and no idea who is real. PadPal offers ID checks, shows only people and rooms that fit your budget, dates and habits, and opens a chat when both sides say yes.",
                },
                {
                    type: "images",
                    label: "The app today, with sample data",
                    layout: "phones",
                    images: [
                        {
                            src: "/images/padpal/people.webp",
                            alt: "Home feed showing a verified person's card with budget and neighborhood",
                            caption: "Swipe on people",
                        },
                        {
                            src: "/images/padpal/rooms.webp",
                            alt: "Home feed showing a room listing with rent and move-in date",
                            caption: "Or on rooms",
                        },
                        {
                            src: "/images/padpal/match.webp",
                            alt: "Match screen saying both people liked each other",
                            caption: "Match when both say yes",
                        },
                        {
                            src: "/images/padpal/chat.webp",
                            alt: "One-to-one chat between two matched people",
                            caption: "Then chat live",
                        },
                    ],
                },
                {
                    type: "facts",
                    items: [
                        { label: "My role", value: "Everything from the requirements doc to production" },
                        { label: "Status", value: "Web app in live beta, iPhone app in TestFlight" },
                        { label: "Front end", value: "React, TypeScript, TanStack Query, Capacitor" },
                        { label: "Back end", value: "Node, Express, MongoDB, Redis" },
                        { label: "Services", value: "Stripe, AWS Rekognition, Ably, Twilio, PostHog" },
                        { label: "Testing and delivery", value: "Playwright, Jest, GitHub Actions, Vercel" },
                    ],
                },
                {
                    type: "embed",
                    label: "Full app walkthrough",
                    title: "PadPal video",
                    shape: "video",
                    url: "https://www.youtube.com/embed/Hd4mF6R9ZKI?autoplay=1&mute=1&loop=1&playlist=Hd4mF6R9ZKI",
                },
            ],
        },
        {
            id: "architecture",
            title: "System architecture",
            navLabel: "Architecture",
            blocks: [
                {
                    type: "text",
                    text: "One React codebase runs on the web and inside an iPhone shell, and both call one Express API.",
                },
                {
                    type: "images",
                    label: "System architecture diagram",
                    layout: "diagram",
                    images: [
                        {
                            src: "/images/padpal/architecture.svg",
                            alt: "Architecture diagram. Web and iPhone clients call an Express API on Vercel Functions. The API uses MongoDB Atlas, Redis and Vercel Blob, and calls Ably, Apple and Google sign-in, Twilio, AWS Rekognition, Stripe, OpenAI moderation, push and email services, and PostHog. Ably sends live events to the clients and Stripe sends webhooks to the API.",
                            caption: "Select the diagram to enlarge it. On a phone, swipe it sideways.",
                        },
                    ],
                },
                {
                    type: "stats",
                    items: [
                        { value: "109", label: "API endpoints across 13 route groups" },
                        { value: "2,500+", label: "automated tests across the app and API" },
                        { value: "9", label: "weighted factors in the matching score" },
                    ],
                },
            ],
        },
        {
            id: "engineering-decisions",
            title: "Key engineering decisions",
            navLabel: "Key decisions",
            blocks: [
                {
                    type: "breakdown",
                    items: [
                        {
                            title: "Matching runs as one database query",
                            parts: [
                                { label: "Why", text: "One MongoDB query finds nearby people, checks both sides' limits and ranks who is left. People who cannot match are never loaded." },
                                { label: "Trade-off", text: "The score exists in JavaScript and in the query, so a test keeps the two equal." },
                            ],
                        },
                        {
                            title: "Live chat on a serverless API",
                            parts: [
                                { label: "Why", text: "There are no servers to run, and costs stay low while PadPal is small. Ably delivers messages, because serverless functions cannot hold connections open." },
                                { label: "Trade-off", text: "It is one more service to depend on, so messages are saved before they are sent and chats reload after a lost connection." },
                            ],
                        },
                        {
                            title: "One React app for web and iPhone",
                            parts: [
                                { label: "Why", text: "As one person, I can build and test each screen once." },
                                { label: "Trade-off", text: "iPhone users need a new build to see a change, and native features need small Swift bridges that I write." },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "design",
            title: "Design",
            blocks: [
                {
                    type: "text",
                    text: (
                        <>
                            I designed PadPal too, starting from a{" "}
                            <a
                                href="https://www.figma.com/proto/txPVDJMpXtP82WFM3THG9r/PadPal?content-scaling=fixed&kind=proto&node-id=89-2&page-id=4%3A11&scaling=contain&starting-point-node-id=89%3A2"
                                target="_blank"
                                rel="noreferrer"
                            >
                                Figma prototype
                            </a>
                            . When some people struggled with swiping, I added motion hints and guided onboarding, then rebuilt
                            the app phone first on a design system that the code uses directly.
                        </>
                    ),
                },
                {
                    type: "images",
                    label: "The redesigned feed on desktop",
                    layout: "single",
                    images: [
                        {
                            src: "/images/padpal/desktop.webp",
                            alt: "Current PadPal desktop layout with a sidebar, a person's card and their details",
                        },
                    ],
                },
            ],
        },
    ],
};

export default padpalData;
