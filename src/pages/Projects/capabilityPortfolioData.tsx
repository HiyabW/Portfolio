import React from "react";
import type { ProjectCaseStudyData } from "./projectCaseStudyTypes.ts";

const capabilityPortfolioData: ProjectCaseStudyData = {
    hero: {
        title: "Capability Portfolio Builder",
        tagline: "A capability portfolio management tool that helps decision makers see which capabilities are worth investing in.",
        dates: "2022 – Present",
        role: "Lead Engineer, and one of the first on the project · The Aerospace Corporation",
        videoSrc: "/images/work/builder.mp4",
        videoLabel: "Mock-up with sample data, not the real product",
    },

    sections: [
        {
            id: "overview",
            title: "At a glance",
            blocks: [
                {
                    type: "text",
                    text: "Whether a capability is worth funding depends on the resources and future plans it is tied to. This tool lets people build that picture as a diagram, from reusable components that carry metrics such as cost and schedule. I helped build it from the ground up, and it is now one of the longer-running projects at the company.",
                },
                {
                    type: "images",
                    label: "Mock-up screens with sample data",
                    layout: "mosaic",
                    images: [
                        {
                            src: "/images/work/builder-diagram.webp",
                            alt: "Mock-up of a diagram with one capability connected to two resources and two future plans, with its details in a side panel",
                            caption: "Everything a capability needs, and what it makes possible",
                        },
                        {
                            src: "/images/work/builder-edit.webp",
                            alt: "Mock-up of editing the cost of a component",
                            caption: "Edit a component once",
                        },
                        {
                            src: "/images/work/builder-shared.webp",
                            alt: "Mock-up of two diagrams showing the same updated component",
                            caption: "It updates wherever it is used",
                        },
                    ],
                },
                {
                    type: "facts",
                    items: [
                        { label: "My role", value: "One of the first engineers, now a lead engineer and owner of the GoJS diagram front end" },
                        { label: "Also worked on", value: "REST APIs, diagram data parsing and database schemas" },
                        { label: "Front end", value: "JavaScript, GoJS" },
                        { label: "Back end", value: "Python, Flask, PostgreSQL" },
                        { label: "Testing and tools", value: "Cypress, Docker" },
                        { label: "Confidentiality", value: "Under NDA, so this page stays high level, with no customer information or real screens" },
                    ],
                },
            ],
        },
        {
            id: "what-i-did",
            title: "What I did",
            blocks: [
                {
                    type: "cards",
                    items: [
                        {
                            title: "Helped start it, now help lead it",
                            desc: "I was one of the first engineers. As the project grew into a large team, I became one of its lead engineers.",
                        },
                        {
                            title: "Own the front end",
                            desc: "I take full ownership of the GoJS diagram work, which is the core of the product.",
                        },
                        {
                            title: "Work across the stack",
                            desc: "I help with the REST APIs, the parsing between GoJS and Python, and how components and metrics are represented in the database.",
                        },
                    ],
                },
                {
                    type: "text",
                    text: (
                        <>
                            More recently, I built an{" "}
                            <a href="/projects/capabilityChatbot">AI chatbot for the tool</a> that answers questions
                            from documents and works with the app's live data.
                        </>
                    ),
                },
            ],
        },
        {
            id: "problem",
            title: "The problem",
            blocks: [
                {
                    type: "text",
                    text: "The customer used to plan in Excel sheets that were passed from person to person. Each sheet held cost and schedule estimates, and deciding what to keep investing in came down to people's best judgment. It was hard to know who had the latest numbers, and a spreadsheet could not show how one capability affected another.",
                },
            ],
        },
        {
            id: "how-it-works",
            title: "How it works",
            blocks: [
                {
                    type: "text",
                    text: "People drag and drop components, such as capabilities and plans, onto a canvas and connect them. The same component can be used again in other diagrams and plans, and its metrics stay attached to it.",
                },
                {
                    type: "video",
                    label: "Mock-up: one component shared by two diagrams",
                    src: "/images/work/builder-update.mp4",
                    alt: "Mock-up video. The cost of a component is changed in one diagram, and the second diagram that uses it updates too.",
                },
            ],
        },
        {
            id: "permissions",
            title: "The hardest problem: who can see what",
            navLabel: "Hardest problem",
            blocks: [
                {
                    type: "text",
                    text: "Not everyone who opens a diagram is allowed to see everything in it. That depends on the group they are in and the permissions on their account. The hard part was saving one diagram, then making sure each person sees only what they are authorized to see.",
                },
                {
                    type: "images",
                    label: "One diagram, two accounts, simplified",
                    layout: "diagram",
                    images: [
                        {
                            src: "/images/diagram-permissions.svg",
                            alt: "The same diagram for two accounts. The first account sees all five nodes. The second has fewer permissions, so two of the nodes are grayed out with a message to request access.",
                        },
                    ],
                },
                {
                    type: "breakdown",
                    items: [
                        {
                            title: "My decision: gray it out, don't hide it",
                            parts: [
                                { label: "What people see", text: "A node they can't open is grayed out, with a message to request access. They know something is there, but see nothing inside it." },
                                { label: "Why it works", text: "The diagram keeps its real shape, and people know there is more to ask for." },
                            ],
                        },
                        {
                            title: "Making it work, and proving it",
                            parts: [
                                { label: "Saving permissions", text: "Each account is tied to a permission level, and the database stores the permissions for the data in a diagram." },
                                { label: "Testing", text: "This took a lot of testing, much of it in Cypress, to make sure authorization always works in production." },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "under-the-hood",
            title: "From canvas to database",
            navLabel: "Under the hood",
            blocks: [
                {
                    type: "text",
                    text: "A diagram has to survive being saved, loaded and reused. The work is in turning what GoJS draws into data the back end can store, and back again.",
                },
                {
                    type: "steps",
                    items: [
                        {
                            title: "Parse the diagram",
                            desc: "I parse the GoJS diagram into clean JSON that is easy for Python to read.",
                            outputs: ["JavaScript", "GoJS", "JSON"],
                        },
                        {
                            title: "Send it through the API",
                            desc: "REST endpoints save a diagram and load it again. I help build these alongside the front end.",
                            outputs: ["REST", "Python", "Flask"],
                        },
                        {
                            title: "Store components as models",
                            desc: "Capabilities, plans and other components each have a place in the database schema, with metrics such as cost and schedule tied to them.",
                            outputs: ["Schema design", "PostgreSQL"],
                        },
                    ],
                },
            ],
        },
        {
            id: "outcome",
            title: "The outcome",
            blocks: [
                {
                    type: "breakdown",
                    items: [
                        {
                            title: "One source of truth",
                            parts: [
                                { label: "Before", text: "Excel sheets passed around, with no easy way to know which copy was current." },
                                { label: "Now", text: "One shared website where everyone sees the latest information." },
                            ],
                        },
                        {
                            title: "Connections people can see",
                            parts: [
                                { label: "Before", text: "Numbers in rows, which did not show how one thing affected another." },
                                { label: "Now", text: "Diagrams that show how capabilities, resources and plans connect, with cost and schedule attached." },
                            ],
                        },
                    ],
                },
            ],
        },
    ],
};

export default capabilityPortfolioData;
