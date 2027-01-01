import React from "react";

import ImageViewer, { Viewer } from "../../components/ImageViewer/ImageViewer.tsx";
import useTitle from "../../components/useTitle.ts";
import "./AboutPage.css";

const background = [
    {
        when: "Now",
        where: "The Aerospace Corporation",
        what: "I design and build dynamic user interfaces using React, JavaScript, HTML and CSS. I also mentor junior developers, lead UI/UX and backend initiatives, and adapt to whatever role a project needs.",
    },
    {
        when: "Recognition",
        where: "Two SPOT Awards",
        what: "For outstanding performance at The Aerospace Corporation.",
    },
    {
        when: "Before",
        where: "ThinqTv",
        what: "Frontend developer intern at a nonprofit supporting women of color in tech through educational resources.",
    },
    {
        when: "Studied",
        where: "UC Riverside",
        what: "B.S. in Computer Science with Business Applications.",
    },
];

// [name, logo in public/images/skills, drawn in one dark colour]
type Skill = [name: string, logo: string, dark?: boolean];
const skills: { group: string; items: Skill[] }[] = [
    {
        group: "Front end",
        items: [["React", "react"], ["Next.js", "nextjs", true], ["TypeScript", "typescript"], ["JavaScript", "javascript"], ["HTML", "html5"], ["CSS", "css3"], ["Webpack", "webpack"]],
    },
    {
        group: "Back end",
        items: [["Node", "nodejs"], ["Express", "express", true], ["Python", "python"], ["FastAPI", "fastapi"], ["Flask", "flask", true], ["REST APIs", "openapi"]],
    },
    {
        group: "Data",
        items: [["PostgreSQL", "postgresql"], ["MongoDB", "mongodb"], ["Redis", "redis"], ["Prisma", "prisma", true]],
    },
    {
        group: "Delivery",
        items: [["Docker", "docker"], ["Kubernetes", "kubernetes"], ["AWS", "aws"], ["CI/CD", "githubactions"], ["Jenkins", "jenkins"], ["Git", "git"]],
    },
    {
        group: "Testing and design",
        items: [["Cypress", "cypress"], ["Jest", "jest"], ["Developer Tools", "chrome"], ["Figma", "figma"]],
    },
];

const photos = [
    { src: "/images/photo4.webp", alt: "A narrow street leading up to a pagoda on a grey day" },
    { src: "/images/photo1.webp", alt: "A freeway running towards a city skyline at sunset" },
    { src: "/images/photo2.webp", alt: "A giant red lantern under a temple gate" },
    { src: "/images/photo3.webp", alt: "Runners racing down a city street" },
    { src: "/images/photo5.webp", alt: "A spire of rock on a beach at dusk" },
    { src: "/images/photo6.webp", alt: "Sunset over a rocky shore" },
];

function AboutPage() {
    useTitle("About");
    const [viewer, setViewer] = React.useState<Viewer | null>(null);

    return (
        <main className="page aboutPage">
            <header className="aboutIntro">
                <div>
                    <h1 className="pageTitle"><span>Hi, I’m Hiyab</span></h1>
                    <p className="pageLead arrive">A full stack developer from Los Angeles, CA ☀️</p>
                    <p className="pageMeta arrive">I build performant, responsive interfaces with modern web tools.</p>
                </div>
                <img className="arrive" src="/images/aboutMe.webp" alt="Hiyab, smiling in a tan blazer on a city street" width="1536" height="1632" />
            </header>

            <section>
                <h2 className="sectionTitle">Background</h2>
                <dl className="aboutRows">
                    {background.map((item) => (
                        <div key={item.where}>
                            <dt>{item.when}</dt>
                            <dd>
                                <h3>{item.where}</h3>
                                <p>{item.what}</p>
                            </dd>
                        </div>
                    ))}
                </dl>
            </section>

            <section>
                <h2 className="sectionTitle">What I work with</h2>
                <dl className="aboutRows">
                    {skills.map(({ group, items }) => (
                        <div key={group}>
                            <dt>{group}</dt>
                            <dd>
                                <ul className="aboutSkills">
                                    {items.map(([name, logo, dark]) => (
                                        <li key={name}>
                                            <img className={dark ? "dark" : undefined} src={`/images/skills/${logo}.svg`} alt="" width="22" height="22" />
                                            {name}
                                        </li>
                                    ))}
                                </ul>
                            </dd>
                        </div>
                    ))}
                </dl>
            </section>

            <section className="aboutPhotos">
                <h2 className="sectionTitle">I also like photography</h2>
                <div className="photoFan">
                    {photos.map((photo, i) => (
                        <button
                            key={photo.src}
                            type="button"
                            style={{ "--i": i - (photos.length - 1) / 2 } as React.CSSProperties}
                            onClick={() => setViewer({ images: photos, index: i })}
                            aria-label={`View larger: ${photo.alt}`}
                        >
                            <img src={photo.src} alt="" loading="lazy" />
                        </button>
                    ))}
                </div>
            </section>

            {viewer && <ImageViewer viewer={viewer} onChange={setViewer} />}
        </main>
    );
}

export default AboutPage;
