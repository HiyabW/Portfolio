import type { ProjectCaseStudyData } from "./projectCaseStudyTypes.ts";

const documentExplorerData: ProjectCaseStudyData = {
    hero: {
        title: "Document Relationship Explorer",
        tagline: "A custom web app that shows how a team's documents relate to each other, and replaced a costly licensed modeling tool.",
        dates: "2023 – 2025",
        role: "Front-End Engineer on a small team",
        videoSrc: "/images/work/explorer.mp4",
        videoLabel: "Mock-up with sample data, not the real product",
    },

    sections: [
        {
            id: "overview",
            title: "At a glance",
            blocks: [
                {
                    type: "text",
                    text: "Policies, requirements and other documents often depend on each other, and it is hard to see how from the files alone. This app draws those ties as a tree, and gives the team one place to upload, compare and follow documents.",
                },
                {
                    type: "images",
                    label: "Mock-up screens with sample data",
                    layout: "mosaic",
                    images: [
                        {
                            src: "/images/work/explorer-tree.webp",
                            alt: "Mock-up of a document tree with a selected document, the one that must be satisfied first, and what changed",
                            caption: "What a document depends on, and what changed in it",
                        },
                        {
                            src: "/images/work/explorer-branches.webp",
                            alt: "Mock-up of a document tree with one branch open",
                            caption: "Open one branch at a time",
                        },
                        {
                            src: "/images/work/explorer-compare.webp",
                            alt: "Mock-up of two documents compared by topic and shared words",
                            caption: "Compare two documents",
                        },
                    ],
                },
                {
                    type: "facts",
                    items: [
                        { label: "What it is", value: "A document mapping and analysis tool built for one customer team" },
                        { label: "Time and team", value: "About 2.5 years, on a small team" },
                        { label: "My role", value: "Mainly front end, in charge of the taxonomy tree and the document comparison page" },
                        { label: "Front end", value: "React, GoJS, custom CSS" },
                        { label: "Storage and deployment", value: "MinIO, Docker, Kubernetes" },
                        { label: "Confidentiality", value: "Under NDA, so this page stays high level, with no official name, customer information or real screens" },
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
                    text: "The team relied on a licensed modeling tool to record which documents belong under which. It was holding them back in four ways.",
                },
                {
                    type: "rows",
                    items: [
                        { title: "Cost", desc: "Paying for a license for everyone in the department was too expensive." },
                        { title: "Missing features", desc: "The team needed things the tool did not support." },
                        { title: "Hard to use", desc: "The application felt dated and took effort to work with." },
                        { title: "Scattered versions", desc: "Documents were sent around as PDFs, so there was no single place to find the latest one." },
                    ],
                },
            ],
        },
        {
            id: "how-it-works",
            title: "How it works",
            blocks: [
                {
                    type: "images",
                    label: "Illustrative example, not a real screen",
                    layout: "diagram",
                    images: [
                        {
                            src: "/images/document-tree.svg",
                            alt: "Example tree. A parent policy links to two requirements, and each requirement links to two documents.",
                            caption: "Parent and child documents drawn as a taxonomy tree.",
                        },
                    ],
                },
                {
                    type: "rows",
                    items: [
                        {
                            title: "See the relationships",
                            desc: "A tree that expands and collapses shows which documents are parents, which are children, and which ones must be satisfied before the next one matters.",
                            tags: ["React", "GoJS"],
                        },
                        {
                            title: "Compare documents",
                            desc: "People can compare documents to see the topics that come up most and the words they share.",
                        },
                        {
                            title: "Upload and stay current",
                            desc: "Uploading a new version updates it for everyone, and people can see what changed. The files live in MinIO, an object store suited to whole documents.",
                            tags: ["MinIO"],
                        },
                    ],
                },
            ],
        },
        {
            id: "what-i-did",
            title: "What I did",
            blocks: [
                {
                    type: "text",
                    text: "I worked mainly on the front end, as part of a small team, and was in charge of two parts of the app.",
                },
                {
                    type: "breakdown",
                    items: [
                        {
                            title: "The taxonomy tree",
                            parts: [
                                { label: "What it shows", text: "Every document, its parents and children, and which ones have to be satisfied first." },
                                { label: "What I built", text: "Branches that expand and collapse, with custom CSS styling for the documents and the links between them." },
                            ],
                        },
                        {
                            title: "The document comparison page",
                            parts: [
                                { label: "What it shows", text: "The topics that come up most in a document, and the words it shares with others." },
                                { label: "What I built", text: "The analytics page where people pick documents and compare them against each other." },
                            ],
                        },
                    ],
                },
                {
                    type: "video",
                    label: "Mock-up: comparing two documents",
                    src: "/images/work/explorer-compare.mp4",
                    alt: "Mock-up video. Two documents are chosen, then their most common topics and shared words appear, with the shared words highlighted in the text.",
                },
            ],
        },
        {
            id: "outcome",
            title: "The outcome",
            blocks: [
                {
                    type: "text",
                    text: "The app replaced the licensed tool for the team. Instead of passing PDFs around, people open one place to see the latest version of a document, what changed in it, and what it connects to.",
                },
            ],
        },
    ],
};

export default documentExplorerData;
