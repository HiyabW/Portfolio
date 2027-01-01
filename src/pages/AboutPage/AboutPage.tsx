import React from "react";

import ImageViewer, { Viewer } from "../../components/ImageViewer/ImageViewer.tsx";
import ScrollFrost from "../../components/ScrollFrost.tsx";
import useTitle from "../../components/useTitle.ts";
import { PORTRAIT, PORTRAIT_BLUR } from "./portrait.ts";
import "./AboutPage.css";

const numbers = [
    { value: "4+", label: "years building full-stack software" },
    { value: "~1,500", label: "engineers in the Claude Code workshops I designed and led" },
    { value: "5", label: "engineers I onboarded and mentored" },
    { value: "6", label: "awards, including four SPOT Awards" },
];

const earlier = [
    { kind: "Previous experience", title: "Frontend Developer Intern", about: "ThinqTv, a nonprofit supporting women of color in tech through educational resources." },
    { kind: "Education", title: "B.S. in Computer Science with Business Applications", about: "University of California, Riverside." },
];

// What each logo does when pointed at, by its file name (the keyframes are in AboutPage.css)
const moves: Record<string, string> = {
    react: "spin", kubernetes: "spin", githubactions: "spin", chrome: "spin", openapi: "spin", fastapi: "zap",
    docker: "sail", mongodb: "sway", flask: "sway", python: "sway", jenkins: "nod", postgresql: "nod",
    claudecode: "hop", redis: "hop", jest: "hop", figma: "hop",
    cursor: "turn", webpack: "turn", nodejs: "turn", prisma: "turn", nextjs: "turn",
};

// [name, logo in public/images/skills, drawn in one dark colour]. `wide` is how many icons sit side by side.
type Skill = [name: string, logo: string, dark?: boolean];
const skills: { group: string; wide: number; items: Skill[] }[] = [
    {
        group: "Front end",
        wide: 4,
        items: [["React", "react"], ["Next.js", "nextjs", true], ["TypeScript", "typescript"], ["JavaScript", "javascript"], ["HTML", "html5"], ["CSS", "css3"], ["D3.js", "d3js"], ["Webpack", "webpack"]],
    },
    {
        group: "Back end",
        wide: 3,
        items: [["Node", "nodejs"], ["Express", "express", true], ["Python", "python"], ["FastAPI", "fastapi"], ["Flask", "flask", true], ["REST APIs", "openapi"]],
    },
    {
        group: "AI",
        wide: 1,
        items: [["Claude Code", "claudecode"], ["Cursor", "cursor", true]],
    },
    {
        group: "Database",
        wide: 2,
        items: [["PostgreSQL", "postgresql"], ["MongoDB", "mongodb"], ["Redis", "redis"], ["Prisma", "prisma", true]],
    },
    {
        group: "Cloud and delivery",
        wide: 3,
        items: [["Docker", "docker"], ["Kubernetes", "kubernetes"], ["AWS", "aws"], ["CI/CD", "githubactions"], ["Jenkins", "jenkins"], ["Git", "git"]],
    },
    {
        group: "Testing and design",
        wide: 2,
        items: [["Cypress", "cypress"], ["Jest", "jest"], ["DevTools", "chrome"], ["Figma", "figma"]],
    },
];

// They fill the columns top to bottom, in this order
const photos = [
    { src: "/images/photo4.webp", width: 724, height: 1086, alt: "A narrow street leading up to a pagoda on a grey day" },
    { src: "/images/photography/stadium.webp", width: 1500, height: 1000, alt: "A packed baseball stadium on a clear afternoon" },
    { src: "/images/photo2.webp", width: 1086, height: 724, alt: "A giant red lantern under a temple gate" },
    { src: "/images/photography/half-dome.webp", width: 1500, height: 1000, alt: "Half Dome rising over a meadow and pine trees in Yosemite" },
    { src: "/images/photo1.webp", width: 1086, height: 724, alt: "A freeway running towards a city skyline at sunset" },
    { src: "/images/photography/cove.webp", width: 1500, height: 1000, alt: "A person in white looking out over a rocky cove with a sea arch" },
    { src: "/images/photography/beach.webp", width: 1500, height: 1000, alt: "A sandy beach and turquoise water seen from a cliff" },
    { src: "/images/photography/white-dresses.webp", width: 1000, height: 1500, alt: "Two women in white and red embroidered dresses, laughing together" },
    { src: "/images/photo3.webp", width: 1086, height: 724, alt: "Runners racing down a city street" },
    { src: "/images/photography/meadow-walk.webp", width: 1500, height: 1000, alt: "A person walking through a sunlit meadow under tall pines" },
    { src: "/images/photography/window-chair.webp", width: 1500, height: 1000, alt: "An armchair and side table by a wall of windows facing a garden" },
    { src: "/images/photo6.webp", width: 1086, height: 724, alt: "Sunset over a rocky shore" },
    { src: "/images/photo5.webp", width: 724, height: 1086, alt: "A spire of rock on a beach at dusk" },
    { src: "/images/photography/fallen-log.webp", width: 1500, height: 1000, alt: "A small figure on a huge fallen log at the edge of a forest" },
    { src: "/images/photography/forest-grass.webp", width: 1000, height: 1500, alt: "Sunlight on tall grass in a green forest" },
    { src: "/images/photography/lake.webp", width: 1500, height: 1000, alt: "A blue lake with docked boats, framed by flowering bushes" },
];

function AboutPage() {
    useTitle("About");
    const [viewer, setViewer] = React.useState<Viewer | null>(null);

    return (
        <main className="page aboutPage">
            <header className="aboutIntro">
                <div>
                    <h1 className="pageTitle"><span>Developer by day, <br />matcha enthusiast by{"\u00a0"}night.</span></h1>
                    <p className="arrive">
                        I’m Hiyab, based in Los Angeles{"\u00a0"}☀️ with a soft spot for UI/UX. I also <a href="#photography">take photos</a>.
                    </p>
                </div>
                <img
                    className="arrive"
                    src={PORTRAIT}
                    style={{ backgroundImage: `url(${PORTRAIT_BLUR})` }}
                    alt="Hiyab, smiling in a tan blazer on a city street"
                    width="1000"
                    height="1063"
                    fetchPriority="high"
                />
            </header>

            <section className="aboutBackground">
                <h2 className="sectionTitle">Background</h2>
                <div>
                    <p className="aboutStory">
                        At <b>The Aerospace Corporation</b> since 2022, I’ve taken a capability portfolio platform from MVP to production, <b>owning its full-stack architecture</b>.
                    </p>
                    <p>
                        I also set up automated testing and CI/CD, build REST APIs and interfaces across projects, and have briefed executive leadership and the CEO on developing with AI.
                    </p>
                    <ul className="aboutNumbers">
                        {numbers.map(({ value, label }) => (
                            <li key={label}><strong>{value}</strong> {label}</li>
                        ))}
                    </ul>
                    <div className="aboutEarlier">
                        {earlier.map(({ kind, title, about }) => (
                            <div key={kind}>
                                <p className="aboutKind">{kind}</p>
                                <h3>{title}</h3>
                                <p>{about}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="aboutTools">
                <h2 className="sectionTitle">What I work with</h2>
                <div className="aboutTrays">
                    {skills.map(({ group, wide, items }) => (
                        <div key={group} style={{ "--wide": wide, "--phone": wide === 3 ? 3 : wide === 1 ? 2 : 4 } as React.CSSProperties}>
                            <h3>{group}</h3>
                            <ul>
                                {items.map(([name, logo, dark]) => (
                                    <li key={name} data-move={moves[logo] ?? "tilt"}>
                                        <span><img className={dark ? "dark" : undefined} src={`/images/skills/${logo}.svg`} alt="" width="34" height="34" /></span>
                                        {name}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </section>

            <section id="photography">
                <h2 className="sectionTitle">I also like photography!</h2>
                <div className="photoWall">
                    {photos.map((photo, i) => (
                        <button
                            key={photo.src}
                            type="button"
                            onClick={() => setViewer({ images: photos, index: i })}
                            aria-label={`View larger: ${photo.alt}`}
                        >
                            <img src={photo.src} alt="" width={photo.width} height={photo.height} loading="lazy" />
                        </button>
                    ))}
                </div>
            </section>

            <ScrollFrost until="footer" />

            {viewer && <ImageViewer viewer={viewer} onChange={setViewer} />}
        </main>
    );
}

export default AboutPage;
