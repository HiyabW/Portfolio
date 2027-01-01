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
                    text: "You swipe on people or rooms, and a chat opens when both sides like each other. PadPal asks about budget, dates and living habits once, then only shows people who could work for each other.",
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
            id: "tech-stack",
            title: "Tech stack",
            blocks: [
                {
                    type: "stats",
                    items: [
                        { value: "109", label: "API endpoints across 13 route groups" },
                        { value: "16", label: "MongoDB data models" },
                        { value: "9", label: "weighted factors in the matching score" },
                    ],
                },
                {
                    type: "rows",
                    items: [
                        {
                            title: "Front end",
                            desc: "A typed single-page app with routes loaded on demand, a saved server-state cache and gesture-driven cards.",
                            tags: ["React 18", "TypeScript", "TanStack Query", "React Router", "Framer Motion", "WebGL", "MapLibre", "Webpack"],
                        },
                        {
                            title: "iPhone",
                            desc: "The same app in a native shell, with Swift bridges I wrote for sign-in, haptics and push.",
                            tags: ["Capacitor", "Swift", "APNs", "TestFlight"],
                        },
                        {
                            title: "API",
                            desc: "A REST API on serverless functions, with an OpenAPI spec, schema validation and one error format.",
                            tags: ["Node.js", "Express", "Joi", "JWT", "OpenAPI", "Vercel Functions", "Cron"],
                        },
                        {
                            title: "Data",
                            desc: "Geospatial, compound, unique and expiring indexes in MongoDB, with Redis for caching and shared request limits.",
                            tags: ["MongoDB Atlas", "Mongoose", "Redis", "Vercel Blob"],
                        },
                        {
                            title: "Integrations",
                            desc: "Live events, ID checks, billing, face match, phone codes, email and content moderation.",
                            tags: ["Ably", "Stripe", "AWS Rekognition", "Twilio", "Resend", "OpenAI moderation"],
                        },
                        {
                            title: "Testing and delivery",
                            desc: "Unit, API and browser tests, with lint and test checks set up for pull requests, plus analytics and error tracking.",
                            tags: ["Jest", "Playwright", "GitHub Actions", "CodeQL", "PostHog", "Vercel"],
                        },
                    ],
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
                    text: "One React codebase runs on the web and inside an iPhone shell, and both call one Express API. Each request passes a rate limit, a token check and schema validation before it reaches a route handler. Outside services that need to report back do it through signed webhooks or live events.",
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
            ],
        },
        {
            id: "under-the-hood",
            title: "Under the hood",
            blocks: [
                { type: "heading", text: "Matching runs as one database query" },
                {
                    type: "text",
                    text: "The feed is a single MongoDB aggregation. A geospatial index narrows people to the search area, both people's hard limits are checked, and each remaining person gets a score out of 100 across nine weighted factors. Photos are joined only for the page that will be shown.",
                },
                {
                    type: "code",
                    label: "Feed pipeline, simplified",
                    code: `User.aggregate([
  // 1. Nearby people who pass the viewer's limits, from a 2dsphere index
  { $geoNear: { near: viewer.point, maxDistance, query: viewerLimits,
                key: "location", distanceField: "distance" } },

  // 2. Keep only people whose own limits accept the viewer
  { $match: viewerFitsTheirLimits },

  // 3. Score: budget 20, move-in 15, location 12, cleanliness 12, ...
  { $addFields: { score: compatibility(viewer) } },

  // 4. People who already liked the viewer come first
  { $sort: { likedViewer: -1, score: -1, lastActiveAt: -1, _id: 1 } },

  // 5. One extra row tells the app if there is another page
  { $limit: PAGE_SIZE + 1 },

  // 6. Join photos for this page only, and drop private fields
  { $lookup: photosByOwner },
  { $project: withoutPrivateFields },
])`,
                },
                { type: "heading", text: "Chat is live without running a socket server" },
                {
                    type: "text",
                    text: "Serverless functions cannot hold connections open, so the API publishes events through Ably. Each person gets a one-hour token that can only listen to their own channel. After a dropped connection, the app checks whether it may have missed events and reloads if so.",
                },
                {
                    type: "images",
                    label: "What happens when someone sends a message",
                    layout: "diagram",
                    images: [
                        {
                            src: "/images/padpal/message-flow.svg",
                            alt: "Sequence diagram. The sender's app posts a message to the Express API, which validates it, saves it to MongoDB, clears cached chat lists in Redis, and publishes it through Ably to the recipient's app. The API then returns the saved message and sends a push or email alert in the background.",
                        },
                    ],
                },
                { type: "heading", text: "More of what I built" },
                {
                    type: "breakdown",
                    items: [
                        {
                            title: "Caching at two levels",
                            parts: [
                                { label: "In the app", text: "Server data is cached per user and saved on the device for a day, so the app opens with content and refreshes behind it." },
                                { label: "In the API", text: "Redis holds each person's first feed page and chat list for five minutes. Likes, passes and messages clear the affected copies." },
                            ],
                        },
                        {
                            title: "Sign-in across web and iPhone",
                            parts: [
                                { label: "Sessions", text: "One-hour access tokens and seven-day refresh tokens tied to a session. The web uses HTTP-only cookies and the iPhone app uses bearer tokens." },
                                { label: "Identity", text: "Stripe Identity checks the ID, a signed webhook reports the result, and Rekognition compares the selfie with profile photos." },
                            ],
                        },
                        {
                            title: "Notifications that know when to wait",
                            parts: [
                                { label: "Delivery", text: "Push goes first, with email when no device takes it. A chat alerts at most once every ten minutes." },
                                { label: "Timing", text: "Alerts wait from 10 PM to 8 AM in the person's own time zone. A scheduled job sends one morning summary of what is still unread." },
                            ],
                        },
                        {
                            title: "Custom interface work",
                            parts: [
                                { label: "Gestures", text: "Swipes lock to one direction, so a diagonal flick still swipes and a vertical one scrolls. Arrow keys work too." },
                                { label: "Graphics", text: "I wrote a WebGL shader for the glass effect, because Safari does not support the CSS version. All glass shares one canvas." },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "engineering-decisions",
            title: "Engineering decisions",
            blocks: [
                {
                    type: "text",
                    text: "The choices that shaped the codebase, and what each one cost.",
                },
                {
                    type: "breakdown",
                    items: [
                        {
                            title: "Two-way matching inside the database query",
                            parts: [
                                { label: "Why", text: "If you can see someone, they can see you. Checking both people's limits in MongoDB means people who cannot match are never loaded." },
                                { label: "Trade-off", text: "The 100-point score exists in JavaScript and as a database expression, so a test keeps the two equal." },
                            ],
                        },
                        {
                            title: "A serverless API with Ably for live updates",
                            parts: [
                                { label: "Why", text: "There are no servers to run and costs stay low while PadPal is small. Serverless functions cannot hold sockets open, so Ably delivers messages." },
                                { label: "Trade-off", text: "One more outside service to depend on. Messages are saved before they are published, and the app reloads its chats after a lost connection." },
                            ],
                        },
                        {
                            title: "One React app for web and iPhone",
                            parts: [
                                { label: "Why", text: "As one person, I can build and test each screen once." },
                                { label: "Trade-off", text: "iPhone users need a new build to see a change, and native features need small Swift bridges." },
                            ],
                        },
                        {
                            title: "ID checks moved off the device",
                            parts: [
                                { label: "Why", text: "The first version compared faces in the browser, which meant downloading large models on every sign-up. Stripe Identity and Rekognition now do it on the server." },
                                { label: "Trade-off", text: "Each check can cost money, so the API enforces a monthly budget." },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "production",
            title: "From prototype to production",
            navLabel: "Production quality",
            blocks: [
                {
                    type: "text",
                    text: "Before inviting real users, I audited my own prototype for security, performance and scale, ranked what I found, and worked through it in phases.",
                },
                {
                    type: "stats",
                    items: [
                        { value: "2,500+", label: "automated tests across the app and API" },
                        { value: "7", label: "feed types tested against each other for who sees whom" },
                        { value: "2", label: "repositories with lint and test checks on every pull request" },
                    ],
                },
                {
                    type: "cards",
                    items: [
                        {
                            title: "Security",
                            desc: "Identity always comes from a signed token in an HTTP-only cookie, every input is validated, and request limits are shared across servers.",
                        },
                        {
                            title: "Performance",
                            desc: "Pages load only when opened, feeds come from one indexed query instead of one per person, and photos moved out of the database.",
                        },
                        {
                            title: "Privacy",
                            desc: "Alerts never include message text, session recordings mask what people type, and deleting an account removes its photos, chats and matches.",
                        },
                    ],
                },
            ],
        },
        {
            id: "what-i-did",
            title: "What I did, from 0 to 1",
            navLabel: "What I did",
            blocks: [
                {
                    type: "steps",
                    items: [
                        {
                            title: "Defined the product",
                            desc: "I compared how people find roommates today, wrote down who PadPal is for and what it will not do, and turned that into requirements and a scoped backlog.",
                            outputs: ["Product requirements", "Competitor review", "Jira backlog"],
                        },
                        {
                            title: "Designed the experience",
                            desc: "I went from low-fidelity wireframes to a clickable Figma prototype, then to a design system that the code uses directly.",
                            outputs: ["Wireframes", "Figma prototype", "Design tokens", "Component library"],
                        },
                        {
                            title: "Built the full stack",
                            desc: "I built the React app, the Express API, the data model and the matching logic, plus sign-in, payments, ID checks, live chat and notifications.",
                            outputs: ["React app", "REST API", "MongoDB schema", "iPhone shell"],
                        },
                        {
                            title: "Shipped it and kept going",
                            desc: "I deployed both halves, set up automated tests, analytics and error tracking, and now use what I learn from the beta to decide what to build next.",
                            outputs: ["Vercel deploys", "CI pipeline", "PostHog events", "TestFlight builds"],
                        },
                    ],
                },
            ],
        },
        {
            id: "problem",
            title: "The problem",
            blocks: [
                {
                    type: "text",
                    text: "Finding a roommate in Los Angeles mostly happens in Facebook groups, Craigslist and older listing sites. Posts go stale, filters are thin, and it is hard to tell who is real. PadPal is built to answer the questions that leaves people with.",
                },
                {
                    type: "rows",
                    items: [
                        {
                            title: "“Is this person real?”",
                            desc: "A free ID and selfie check earns a verified badge. Profile photos have to match the selfie, one ID can verify only one account, and every feed has a verified-only filter.",
                        },
                        {
                            title: "“Would we get along?”",
                            desc: "Sign-up collects only what matching needs. People are ranked on nine factors, including budget, move-in date, cleanliness and guests.",
                        },
                        {
                            title: "“Is this room real?”",
                            desc: "Hosts take two live photos at the address before a listing goes up. Seekers see the neighborhood, never the exact address.",
                        },
                        {
                            title: "“Why is nobody replying?”",
                            desc: "Chat opens only after both sides say yes, and people who leave others waiting are asked if they are still looking.",
                        },
                    ],
                },
            ],
        },
        {
            id: "design",
            title: "Design: from prototype to design system",
            navLabel: "Design",
            blocks: [
                {
                    type: "text",
                    text: "The first version was a desktop-first web app. Some people struggled with swiping, so I added motion hints and guided onboarding. When I rebuilt PadPal I designed for phones first and replaced one-off styles with a design system.",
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
                {
                    type: "cards",
                    items: [
                        {
                            title: "One source of truth",
                            desc: "Color, type, spacing and button sizes are tokens. A test fails if a font size, weight or family is not one of them.",
                        },
                        {
                            title: "Phone first, every screen",
                            desc: "A tab bar and bottom sheets on phones become a sidebar, split chat and dialogs on larger screens, from the same components.",
                        },
                        {
                            title: "Accessible by default",
                            desc: "Tap targets are at least 44px, swipes have button and keyboard equivalents, and animations respect reduced-motion settings.",
                        },
                    ],
                },
                {
                    type: "embed",
                    label: "Original interactive prototype",
                    title: "PadPal prototype in Figma",
                    shape: "prototype",
                    url: "https://www.figma.com/embed?embed_host=share&url=https%3A%2F%2Fwww.figma.com%2Fproto%2FtxPVDJMpXtP82WFM3THG9r%2FPadPal%3Fcontent-scaling%3Dfixed%26kind%3Dproto%26node-id%3D89-2%26page-id%3D4%253A11%26scaling%3Dcontain%26starting-point-node-id%3D89%253A2",
                },
            ],
        },
        {
            id: "whats-next",
            title: "What I learned and what's next",
            navLabel: "Learnings and next steps",
            blocks: [
                {
                    type: "cards",
                    items: [
                        {
                            title: "Ask for less up front",
                            desc: "Hobbies, habits and fun questions moved out of sign-up and into the profile, so people reach the feed sooner.",
                        },
                        {
                            title: "Write decisions down",
                            desc: "Keeping requirements, a technical design and trade-offs in writing makes it much easier to change direction without losing the reason behind things.",
                        },
                        {
                            title: "Next: let real use tune the ranking",
                            desc: "The score's weights are informed guesses today. PadPal records which cards were shown, so I can compare them with likes, matches and replies.",
                        },
                    ],
                },
            ],
        },
    ],
};

export default padpalData;
