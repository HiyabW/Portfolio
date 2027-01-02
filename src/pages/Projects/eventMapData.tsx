import type { ProjectCaseStudyData } from "./projectCaseStudyTypes.ts";

const eventMapData: ProjectCaseStudyData = {
    hero: {
        title: "Geospatial Event Mapping Platform",
        tagline: "A web platform that analyzes data from many sources and shows on a world map where events are concentrated.",
        dates: "2026 – Present",
        role: "Full-Stack Developer, focused on data and APIs",
        videoSrc: "/images/work/event-map.mp4",
        videoLabel: "Mock-up with sample data, not the real product",
    },

    sections: [
        {
            id: "overview",
            title: "At a glance",
            blocks: [
                {
                    type: "text",
                    text: "The platform gathers time series data from several providers, runs algorithms on it, and shows the results on a world map. I benchmarked databases for it on Kubernetes, redesigned the schema, and built many of the APIs behind the map and charts. Queries now run about 30% faster.",
                },
                {
                    type: "images",
                    label: "Mock-up screens with sample data",
                    layout: "mosaic",
                    images: [
                        {
                            src: "/images/work/event-map-world.webp",
                            alt: "Mock-up of a world map with hexagon cells over made-up hot spots, colored by score",
                            caption: "H3 cells over a world map, with made-up hot spots",
                        },
                        {
                            src: "/images/work/event-map-cell.webp",
                            alt: "Mock-up of the map with one hexagon selected and its score shown",
                            caption: "Look closer at one cell",
                        },
                        {
                            src: "/images/work/event-map-chart.webp",
                            alt: "Mock-up of a scatter plot of scores for a chosen time range",
                            caption: "Or read the scores as a chart",
                        },
                    ],
                },
                {
                    type: "facts",
                    items: [
                        { label: "My focus", value: "Database benchmarking, schema redesign and REST APIs" },
                        { label: "Also worked on", value: "Parts of the front end" },
                        { label: "Front end", value: "Next.js, React, H3" },
                        { label: "Back end", value: "Python, FastAPI, TimescaleDB" },
                        { label: "Load testing", value: "Locust, Docker, Gitea, Kubernetes, AWS" },
                        { label: "Worked with", value: "Scientists who helped design the algorithms" },
                        { label: "Confidentiality", value: "High level only, with no data sources, customer information or real screens" },
                    ],
                },
                {
                    type: "images",
                    label: "How data moves through the platform, simplified",
                    layout: "diagram",
                    images: [
                        {
                            src: "/images/event-map-flow.svg",
                            alt: "Flow diagram. Data from several providers is stored in TimescaleDB, processed by algorithms behind a FastAPI service, and shown on a map and charts in a Next.js app.",
                        },
                    ],
                },
            ],
        },
        {
            id: "database",
            title: "Choosing a database by measuring",
            navLabel: "Database benchmarking",
            blocks: [
                {
                    type: "text",
                    text: "The platform started on plain PostgreSQL tables, with a schema from its early days. By the time I took this on, it held a large amount of time-based data that could not be filtered efficiently. I spent a few months finding out what would serve it better.",
                },
                {
                    type: "steps",
                    items: [
                        {
                            title: "Test the options under load",
                            desc: "I wrote load tests in Locust and ran them against plain PostgreSQL, TimescaleDB and InfluxDB 1, first locally and then on Kubernetes.",
                            outputs: ["Locust", "PostgreSQL", "TimescaleDB", "InfluxDB 1"],
                        },
                        {
                            title: "Redesign the schema",
                            desc: "The original schema did not fit the data we had, so I changed it to let queries filter on the fields people need.",
                            outputs: ["Schema design", "Query performance"],
                        },
                        {
                            title: "Move to hypertables",
                            desc: "TimescaleDB gave the better numbers for our queries, so we moved to it. It extends PostgreSQL, which meant changing how tables are stored without leaving PostgreSQL behind.",
                            outputs: ["TimescaleDB", "Hypertables"],
                        },
                    ],
                },
                {
                    type: "breakdown",
                    items: [
                        {
                            title: "Why hypertables suit this data",
                            parts: [
                                { label: "Plain table", text: "One very large table, with B-tree indexes that keep growing along with it." },
                                { label: "Hypertable", text: "The table is split into chunks by time, so a query for a time range only reads the chunks it needs." },
                            ],
                        },
                        {
                            title: "Why TimescaleDB over InfluxDB",
                            parts: [
                                { label: "Fit for our queries", text: "Most of our queries cover long ranges of time. In my tests, InfluxDB 1 did not handle those well." },
                                { label: "Fit for the team", text: "Moving from PostgreSQL was straightforward, and most of the team already knew SQL but not InfluxQL, so nobody had to learn a new query language." },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "kubernetes",
            title: "Load testing on Kubernetes",
            blocks: [
                {
                    type: "text",
                    text: "I started with each database hosted on my own machine, then did most of the testing on deployed versions. I set up a private Kubernetes namespace in my company's AWS environment and ran the load tests there.",
                },
                {
                    type: "images",
                    label: "How a deployed test ran, simplified",
                    layout: "diagram",
                    images: [
                        {
                            src: "/images/event-map-benchmark.svg",
                            alt: "Diagram. Locust tests packed in a Docker image are pushed to the Gitea image registry. In a private Kubernetes namespace on AWS, a Locust job pulls that image and sends queries to a pod running the database being tested, and the pod keeps its data on a persistent volume claim.",
                        },
                    ],
                },
                {
                    type: "cards",
                    items: [
                        {
                            title: "Databases as pods",
                            desc: "I deployed the databases from their images, and each test ran against the live pod.",
                        },
                        {
                            title: "Data on a PVC",
                            desc: "A persistent volume claim held the test data, separate from the pod itself.",
                        },
                        {
                            title: "Locust in a container",
                            desc: "I containerized my Locust tests and pushed the image to Gitea. A Kubernetes job pulled it from there and ran the load test.",
                        },
                    ],
                },
                {
                    type: "text",
                    text: "My final numbers came mainly from these deployed runs, not from my own machine.",
                },
            ],
        },
        {
            id: "apis",
            title: "APIs for the algorithms",
            navLabel: "Algorithm APIs",
            blocks: [
                {
                    type: "text",
                    text: "I worked with scientists to turn their algorithms into something people can explore. Each person picks the algorithm they want, and the map updates to show its results. I built many of the REST endpoints that supply this data.",
                },
                {
                    type: "cards",
                    items: [
                        {
                            title: "World map",
                            desc: "Results are grouped into H3 cells, a grid of hexagons that covers the globe, and each cell is colored by its result.",
                        },
                        {
                            title: "Scatter plots",
                            desc: "Some algorithms are easier to read as points on a chart, so the API supplies data in that form too.",
                        },
                    ],
                },
                {
                    type: "video",
                    label: "Mock-up: filtering a chart by time",
                    src: "/images/work/event-map-chart.mp4",
                    alt: "Mock-up video. A time range is narrowed from a full day to seven hours, and the scatter plot updates to match.",
                },
            ],
        },
        {
            id: "outcome",
            title: "The outcome",
            blocks: [
                {
                    type: "cards",
                    items: [
                        {
                            title: "Faster queries",
                            desc: "Queries run about 30% faster after the schema redesign and the move to TimescaleDB.",
                        },
                        {
                            title: "Data that can be filtered",
                            desc: "The new schema supports the filters that the original one could not.",
                        },
                        {
                            title: "Results people can see",
                            desc: "Anyone using the platform can pick an algorithm and see its results on a world map or a chart.",
                        },
                    ],
                },
            ],
        },
    ],
};

export default eventMapData;
