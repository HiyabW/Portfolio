import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "react-router-dom";

import ImageViewer, { Viewer } from "../../components/ImageViewer/ImageViewer.tsx";
import ScrollFrost from "../../components/ScrollFrost.tsx";
import useTitle from "../../components/useTitle.ts";
import { usePageTransition } from "../../context/TransitionContext.tsx";
import { projects } from "../HomePage/projects.js";
import CaseStudyBlockView from "./CaseStudyBlocks.tsx";
import VideoBar from "./VideoBar.tsx";
import "./ProjectCaseStudyTemplate.css";
import { loadGame } from "./loadGame.ts";
import type { CaseStudySection, ProjectCaseStudyData } from "./projectCaseStudyTypes.ts";

const sectionMotion = {
    initial: { y: 18, opacity: 0 },
    whileInView: { y: 0, opacity: 1 },
    transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const },
    // A share of the section's height would never be reached by sections much taller than the screen.
    viewport: { once: true, amount: "some", margin: "0px 0px -80px 0px" },
} as const;

/** The section being read: the last one whose top has passed a line 40% down the screen. */
function useActiveSection(sections: CaseStudySection[]) {
    const [active, setActive] = useState(sections[0]?.id);

    useEffect(() => {
        const update = () => {
            const line = window.innerHeight * 0.4;
            // A short last section may never reach the line, so the bottom of the page counts too.
            const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
            const passed = sections.filter((s) => atBottom || (document.getElementById(s.id)?.getBoundingClientRect().top ?? Infinity) <= line);
            setActive((passed[passed.length - 1] ?? sections[0])?.id);
        };
        update();
        window.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        return () => {
            window.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
        };
    }, [sections]);

    return active;
}

/** The first frame of each opening video is saved beside it, as a .jpg. */
const posterOf = (video: string) => video.replace(/\.\w+$/, ".jpg");

function NextProject({ path }: { path: string }) {
    const { transitionTo } = usePageTransition();
    // Pages that have no card on the home page lead to the first project.
    const next = projects[(projects.findIndex((p) => p.link === path) + 1) % projects.length];

    useEffect(() => {
        if (next.link === "/projects/tokyoAfterfall") loadGame();
    }, [next]);

    const open = (e: React.MouseEvent<HTMLElement>) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return; // new tab or window, as usual
        e.preventDefault();
        transitionTo(next.link, "project", e.currentTarget.querySelector("img"));
    };

    return (
        <a className="csNext" href={next.link} onClick={open} style={{ "--glow-color": next.glow } as React.CSSProperties}>
            <span>
                <span className="pageMeta">Next project</span>
                <span className="sectionTitle">{next.name}</span>
                <span className="csNextDesc">{next.desc}</span>
            </span>
            <img src={next.img} alt="" loading="lazy" />
        </a>
    );
}

function ProjectCaseStudyTemplate({ data }: { data: ProjectCaseStudyData }) {
    const { hero, sections, accentColor } = data;
    const { pathname } = useLocation();
    const activeSectionId = useActiveSection(sections);
    const [viewer, setViewer] = useState<Viewer | null>(null);
    const heroVideo = useRef<HTMLVideoElement>(null);
    useTitle(hero.title);

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
    }, []);

    // Each project keeps the colour it has on the home page.
    const glow = projects.find((p) => p.link === pathname)?.glow ?? accentColor?.primary ?? "#3b82f6";

    return (
        <main className="page caseStudyPage" style={{ "--glow-color": glow } as React.CSSProperties}>
            <header className="csHero">
                <h1 className="pageTitle"><span>{hero.title}</span></h1>
                <p className="pageLead arrive">{hero.tagline}</p>
                <p className="pageMeta arrive">
                    {hero.role}
                    <br />
                    {hero.dates}
                </p>
                {hero.buttons && hero.buttons.length > 0 && (
                    <div className="csHeroActions arrive">
                        {hero.buttons.map((btn) => (
                            <a key={btn.label} className={btn.primary ? "csButton primary" : "csButton"} href={btn.url} target="_blank" rel="noreferrer">
                                {btn.label}
                            </a>
                        ))}
                    </div>
                )}
            </header>

            {hero.media && <div className="csHeroMedia arrive">{hero.media}</div>}
            {hero.videoSrc && !hero.media && (
                <figure className="csHeroMedia arrive">
                    <video ref={heroVideo} style={{ aspectRatio: hero.videoRatio ?? "16 / 9" }} src={hero.videoSrc} poster={posterOf(hero.videoSrc)} autoPlay loop muted playsInline />
                    {hero.videoControls && <VideoBar video={heroVideo} label={hero.videoLabel ?? "Video"} />}
                    <figcaption className="csLabel">{hero.videoLabel ?? "Preview"}</figcaption>
                </figure>
            )}

            <div className="csLayout">
                <nav className="csToc" aria-label="On this page">
                    {sections.map((section) => (
                        <a key={section.id} href={`#${section.id}`} aria-current={activeSectionId === section.id ? "true" : undefined}>
                            {section.navLabel ?? section.title}
                        </a>
                    ))}
                </nav>

                <div className="csContent">
                    {sections.map((section) => (
                        <motion.section key={section.id} id={section.id} className="csSection" {...sectionMotion}>
                            <h2 className="sectionTitle">{section.title}</h2>
                            {section.blocks.map((block, i) => (
                                <CaseStudyBlockView
                                    key={i}
                                    block={block}
                                    onOpenImage={(images, index) => setViewer({ images, index })}
                                />
                            ))}
                        </motion.section>
                    ))}
                </div>
            </div>

            <NextProject path={pathname} />
            <ScrollFrost until=".csNext" />

            {viewer && <ImageViewer viewer={viewer} onChange={setViewer} />}
        </main>
    );
}

export default ProjectCaseStudyTemplate;
