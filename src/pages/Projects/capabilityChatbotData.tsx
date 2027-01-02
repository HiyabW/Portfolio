import React from "react";
import type { ProjectCaseStudyData } from "./projectCaseStudyTypes.ts";

const capabilityChatbotData: ProjectCaseStudyData = {
    hero: {
        title: "AI Chatbot for the Capability Portfolio Builder",
        tagline: "A chatbot that answers questions from a team's documents, and can read and change the app's live data on request.",
        dates: "Late 2026 – Present",
        role: "Full-Stack Developer, AI integration",
        videoSrc: "/images/work/chatbot.mp4",
        videoLabel: "Mock-up with sample data, not the real product",
    },

    sections: [
        {
            id: "overview",
            title: "At a glance",
            blocks: [
                {
                    type: "text",
                    text: (
                        <>
                            I built this chatbot inside the{" "}
                            <a href="/projects/capabilityPortfolio">Capability Portfolio Builder</a>. People can ask
                            about documents the team has stored, ask about the data in the app right now, or have it
                            create a new plan, resource or diagram for them.
                        </>
                    ),
                },
                {
                    type: "images",
                    label: "Mock-up screens with sample data",
                    layout: "mosaic",
                    images: [
                        {
                            src: "/images/work/chatbot-create.webp",
                            alt: "Mock-up of the chatbot adding a future plan, which appears in the diagram",
                            caption: "Ask for a new plan, and it appears in the diagram",
                        },
                        {
                            src: "/images/work/chatbot-documents.webp",
                            alt: "Mock-up of the chatbot answering from three documents",
                            caption: "Answers from documents",
                        },
                        {
                            src: "/images/work/chatbot-data.webp",
                            alt: "Mock-up of the chatbot adding up the costs in a diagram",
                            caption: "Answers from live data",
                        },
                    ],
                },
                {
                    type: "facts",
                    items: [
                        { label: "What it is", value: "An AI feature inside an existing internal tool" },
                        { label: "What I built", value: "The chat interface, document search, tool calls and the agent behind them" },
                        { label: "AI", value: "OpenCode SDK, retrieval-augmented generation (RAG), tool calling" },
                        { label: "Data and tools", value: "Vector database, MinIO, Docker, the app's own APIs" },
                        { label: "First version", value: "A custom two-step harness in Python" },
                        { label: "Confidentiality", value: "High level only, with no customer information or real screens" },
                    ],
                },
            ],
        },
        {
            id: "how-it-works",
            title: "Two ways to answer",
            navLabel: "How it works",
            blocks: [
                {
                    type: "images",
                    label: "Chatbot architecture, simplified",
                    layout: "diagram",
                    images: [
                        {
                            src: "/images/chatbot-architecture.svg",
                            alt: "Architecture diagram. The chat window talks to a chatbot built on the OpenCode SDK. The chatbot can search a vector database of document embeddings, or call the app's APIs to read and write app data. A scheduled job turns documents in MinIO into embeddings.",
                        },
                    ],
                },
                {
                    type: "breakdown",
                    items: [
                        {
                            title: "From documents, with RAG",
                            parts: [
                                { label: "Before a question", text: "A scheduled job takes the documents stored in MinIO, creates vector embeddings for them and saves those in a vector database." },
                                { label: "When someone asks", text: "The chatbot searches the vector database for the passages that fit the question, and answers from them." },
                            ],
                        },
                        {
                            title: "From live data, with tool calls",
                            parts: [
                                { label: "What it can reach", text: "The chatbot lives in the same codebase as the app, so its tools are the APIs the app already has." },
                                { label: "What it can do", text: "It can create, read, update and delete data. Someone can ask what is in the database now, or ask for a new plan, resource or diagram." },
                            ],
                        },
                    ],
                },
                {
                    type: "video",
                    label: "Mock-up: answering from documents",
                    src: "/images/work/chatbot-documents.mp4",
                    alt: "Mock-up video. Someone asks a question, the chatbot searches the stored documents, and then writes an answer from them.",
                },
            ],
        },
        {
            id: "harness",
            title: "From my own harness to an SDK",
            navLabel: "Custom harness to SDK",
            blocks: [
                {
                    type: "text",
                    text: "I wrote the first version of the agent loop myself. Each message called the model twice: once to choose a tool, and again to answer with what the tool returned. My Python code ran the tool in between, so that step was always predictable.",
                },
                {
                    type: "code",
                    label: "The first version, as a simplified sketch",
                    code: `def answer(question):
    # 1. Ask the model which tool fits: documents, app APIs or its own knowledge
    choice = model.pick_tool(question, tools)

    # 2. Plain Python runs the tool, for example "get this capability"
    result = tools[choice.name].run(choice.arguments)

    # 3. Ask again, now with the tool's JSON result
    return model.answer(question, choice, result)`,
                },
                {
                    type: "text",
                    text: "It worked, but it was inefficient and limited. I moved the chatbot to the OpenCode SDK, which made the code cleaner and the chatbot able to do more.",
                },
                {
                    type: "breakdown",
                    items: [
                        {
                            title: "What changed",
                            parts: [
                                { label: "My harness", text: "One tool for each question, with two model calls every time." },
                                { label: "OpenCode SDK", text: "Several tools at once, and it remembers what was said earlier in the chat." },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "what-it-shows",
            title: "What I took from it",
            blocks: [
                {
                    type: "cards",
                    items: [
                        {
                            title: "Match the source to the question",
                            desc: "Documents and live data need different tools, so the chatbot has to choose well before it answers.",
                        },
                        {
                            title: "Reuse the APIs you have",
                            desc: "The app's APIs could already do the work, so the chatbot did not need its own way into the data.",
                        },
                        {
                            title: "Build it once, then know when to switch",
                            desc: "Writing my own harness showed me how agents work, and made its limits clear enough to replace it.",
                        },
                    ],
                },
            ],
        },
    ],
};

export default capabilityChatbotData;
