import type { ProjectCaseStudyData } from "./projectCaseStudyTypes.ts";

const aiAgentsData: ProjectCaseStudyData = {
    hero: {
        title: "AI Development Agents",
        tagline: "A set of AI agents meant to standardize how teams at The Aerospace Corporation learn from existing code, add features and build software.",
        dates: "2026 – Present",
        role: "AI workflow design, agent development, technical writing",
        videoSrc: "/images/work/agents.mp4",
        videoLabel: "Illustration with sample data, not the real product",
    },

    sections: [
        {
            id: "overview",
            title: "At a glance",
            blocks: [
                {
                    type: "text",
                    text: "Teams across a company often solve the same problems, each in its own way. I am building a set of AI agents to give them one shared way to understand software that already exists, carry a feature into another project, and build new things.",
                },
                {
                    type: "facts",
                    items: [
                        { label: "My part", value: "Designing the workflow and building the agents" },
                        { label: "Meant for", value: "Development teams across the company" },
                        { label: "Method", value: "Spec-driven development" },
                        { label: "Tried on", value: "Small pieces such as libraries first, then a full feature" },
                        { label: "Skills", value: "AI agents, workflow design, technical writing" },
                        { label: "Confidentiality", value: "High level only, with no project names or source code" },
                    ],
                },
            ],
        },
        {
            id: "impact",
            title: "Why it matters",
            navLabel: "Impact",
            blocks: [
                {
                    type: "text",
                    text: "The people who build a feature become the only experts on it. When another project wants the same thing, they are pulled in to help, sometimes for longer than they should be. The agents are meant to change that for every team, not only mine.",
                },
                {
                    type: "cards",
                    items: [
                        {
                            title: "One way of working",
                            desc: "Teams follow the same process, so work from one project makes sense to the next.",
                        },
                        {
                            title: "Good work travels",
                            desc: "A feature that one team has built can help another, without starting from zero.",
                        },
                        {
                            title: "Experts get their time back",
                            desc: "The original team can pass on what it knows and does not have to stay on as support.",
                        },
                    ],
                },
            ],
        },
        {
            id: "spec",
            title: "The document is the handoff",
            navLabel: "Spec-driven handoff",
            blocks: [
                {
                    type: "text",
                    text: "The whole approach is spec-driven development. The agents read the source code and turn it into a comprehensive technical design document (TDD). Project B starts from that document, so the handoff between the two teams stays clean.",
                },
                {
                    type: "images",
                    label: "From source code to handoff, simplified",
                    layout: "diagram",
                    images: [
                        {
                            src: "/images/agents-handoff.svg",
                            alt: "Diagram. In Project A, AI agents read the source code and write a technical design document. Project B starts from that document, either to build an exact replica or to fit the feature into its own project.",
                        },
                    ],
                },
            ],
        },
        {
            id: "roadblock",
            title: "The roadblock: one document, two goals",
            navLabel: "The roadblock",
            blocks: [
                {
                    type: "text",
                    text: "I started with small pieces, such as libraries, and then moved on to a full feature that one project had and another wanted. Sometimes the goal is an exact replica, and sometimes it is to fit the work into a new project. The same document could not serve both.",
                },
                {
                    type: "breakdown",
                    items: [
                        {
                            title: "Copy: an exact replica",
                            parts: [
                                { label: "For example", text: "Rewriting a library in a different language." },
                                { label: "What the document must do", text: "Pin down everything the original does, because only the language is meant to change." },
                            ],
                        },
                        {
                            title: "Adapt: the same idea, made to fit",
                            parts: [
                                { label: "For example", text: "Bringing a full feature from Project A into Project B." },
                                { label: "What the document must do", text: "Explain the feature, and leave room for Project B's own interface, schemas, API models and tools." },
                            ],
                        },
                    ],
                },
                {
                    type: "text",
                    text: "So the real design problem was the document itself. I had to work out its format and sections, and design the agents to keep some sections, leave some out and write others differently, depending on what the person wants to do.",
                },
            ],
        },
        {
            id: "what-i-learned",
            title: "What I learned",
            blocks: [
                {
                    type: "cards",
                    items: [
                        {
                            title: "Start from the goal",
                            desc: "Whether someone wants to copy or adapt decides what the document has to say, so that question comes first.",
                        },
                        {
                            title: "Most of the work is not code",
                            desc: "It is understanding how AI works, how people work, and what has to be written down so that the next step goes right.",
                        },
                        {
                            title: "Start small",
                            desc: "Trying the workflow on small pieces first let me get it right before taking on a whole feature.",
                        },
                    ],
                },
            ],
        },
    ],
};

export default aiAgentsData;
