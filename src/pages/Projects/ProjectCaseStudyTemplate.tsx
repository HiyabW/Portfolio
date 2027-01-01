import React, { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { motion } from "framer-motion";

import MyButton from "../../components/Button.tsx";
import CaseStudyBlockView from "./CaseStudyBlocks.tsx";
import "./ProjectCaseStudyTemplate.css";
import type { CaseStudySection, ImageItem, ProjectCaseStudyData } from "./projectCaseStudyTypes.ts";

const MotionBox = motion(Box);

const heroVariants = {
    hidden: { y: 14, opacity: 0 },
    visible: {
        y: 0,
        opacity: 1,
        transition: { duration: 0.4, delay: 0.1, ease: [0.25, 0.46, 0.45, 0.94] as const },
    },
};

const sectionVariants = {
    hidden: { y: 14, opacity: 0 },
    visible: {
        y: 0,
        opacity: 1,
        transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] as const },
    },
};

// A share of the section's height would never be reached by sections much taller than the screen.
const sectionViewport = { once: true, amount: "some", margin: "0px 0px -80px 0px" } as const;

type TocProps = {
    sections: CaseStudySection[];
    activeSectionId: string | null;
};

function CaseStudyToc({ sections, activeSectionId }: TocProps) {
    const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
        e.preventDefault();
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    return (
        <Box component="nav" className="csToc" aria-label="On this page">
            <Stack spacing={1} className="csTocList">
                {sections.map((section) => (
                    <a
                        key={section.id}
                        href={`#${section.id}`}
                        className={`csTocLink ${activeSectionId === section.id ? "active" : ""}`}
                        onClick={(e) => handleClick(e, section.id)}
                    >
                        {section.navLabel ?? section.title}
                    </a>
                ))}
            </Stack>
        </Box>
    );
}

type Viewer = { images: ImageItem[]; index: number };

function ImageViewer({ viewer, onChange }: { viewer: Viewer; onChange: (next: Viewer | null) => void }) {
    const { images, index } = viewer;
    const image = images[index];

    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onChange(null);
            if (e.key === "ArrowRight" && index < images.length - 1) onChange({ images, index: index + 1 });
            if (e.key === "ArrowLeft" && index > 0) onChange({ images, index: index - 1 });
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [images, index, onChange]);

    return (
        <Box
            className="csLightboxOverlay"
            onClick={() => onChange(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Image viewer"
        >
            <Box className="csLightboxContent csGalleryLightbox" onClick={(e) => e.stopPropagation()}>
                <button className="csLightboxClose" onClick={() => onChange(null)} aria-label="Close" autoFocus>
                    ✕
                </button>
                {index > 0 && (
                    <button
                        className="csGalleryNav csGalleryNavPrev"
                        onClick={() => onChange({ images, index: index - 1 })}
                        aria-label="Previous image"
                    >
                        ‹
                    </button>
                )}
                <Box className="csLightboxImgWrap">
                    <img src={image.src} alt={image.alt} className="csLightboxImg" />
                </Box>
                {index < images.length - 1 && (
                    <button
                        className="csGalleryNav csGalleryNavNext"
                        onClick={() => onChange({ images, index: index + 1 })}
                        aria-label="Next image"
                    >
                        ›
                    </button>
                )}
                {images.length > 1 && (
                    <Typography className="csGalleryCounter">
                        {index + 1} / {images.length}
                    </Typography>
                )}
            </Box>
        </Box>
    );
}

function ProjectCaseStudyTemplate({ data }: { data: ProjectCaseStudyData }) {
    const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
    const [videoExpanded, setVideoExpanded] = useState(false);
    const [viewer, setViewer] = useState<Viewer | null>(null);

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
    }, []);

    useEffect(() => {
        const lastSection = data.sections[data.sections.length - 1];
        const handleScroll = () => {
            setVideoExpanded(window.scrollY > 60);
            // A short last section never reaches the line the observer below watches.
            const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
            if (atBottom && lastSection) setActiveSectionId(lastSection.id);
        };
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, [data.sections]);

    useEffect(() => {
        // The active section is the one crossing a line a third of the way down the screen.
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) setActiveSectionId(entry.target.id);
                });
            },
            { rootMargin: "-33% 0px -66% 0px" }
        );

        data.sections.forEach((section) => {
            const el = document.getElementById(section.id);
            if (el) observer.observe(el);
        });
        return () => observer.disconnect();
    }, [data.sections]);

    const accentStyle = data.accentColor
        ? ({
              "--cs-accent": data.accentColor.primary,
              "--cs-accent-bg": data.accentColor.background,
          } as React.CSSProperties)
        : undefined;

    return (
        <Box className="caseStudyPage" style={accentStyle}>
            <Grid container spacing={6} className="csLayout">

                {/* ── Hero ── */}
                <MotionBox
                    className={`csHero${videoExpanded ? " csHeroExpanded" : ""}`}
                    variants={heroVariants}
                    initial="hidden"
                    animate="visible"
                >
                    <Stack spacing={3} alignItems="left" className="csHeroText">
                        <Typography align="left">{data.hero.title}</Typography>
                        <Typography className="subheader" align="left">
                            {data.hero.tagline}
                        </Typography>
                        <Box>
                            <Typography className="halfOpacity" align="left">
                                {data.hero.dates}
                            </Typography>
                            <Typography className="halfOpacity" align="left">
                                {data.hero.role}
                            </Typography>
                        </Box>
                        {data.hero.buttons && data.hero.buttons.length > 0 && (
                            <Stack direction="row" spacing={2} className="csHeroActions">
                                {data.hero.buttons.map((btn) => (
                                    <MyButton
                                        key={btn.label}
                                        sx={
                                            btn.primary
                                                ? { backgroundColor: "#0091E7", color: "white", border: 0 }
                                                : {}
                                        }
                                        onClick={() => window.open(btn.url, "_blank")}
                                    >
                                        <Typography className="skillsBadges">{btn.label}</Typography>
                                    </MyButton>
                                ))}
                            </Stack>
                        )}
                    </Stack>
                    {data.hero.media && <Box sx={{ mt: "3vw" }}>{data.hero.media}</Box>}
                    {data.hero.videoSrc && !data.hero.media && (
                        <Box className="csMediaBlock" sx={{ mt: "3vw" }}>
                            <Typography className="csVideoLabel">
                                {data.hero.videoLabel ?? "Preview"}
                            </Typography>
                            <Box className="csHeroMedia">
                                <video
                                    src={data.hero.videoSrc}
                                    className="csHeroVideo"
                                    autoPlay
                                    loop
                                    muted
                                    playsInline
                                />
                            </Box>
                        </Box>
                    )}
                </MotionBox>

                {/* ── TOC ── */}
                <Grid size={{ xs: 12, md: 3 }}>
                    <CaseStudyToc sections={data.sections} activeSectionId={activeSectionId} />
                </Grid>

                {/* ── Content ── */}
                <Grid size={{ xs: 12, md: 9 }} className="csContent">
                    <Stack spacing={10}>
                        {data.sections.map((section) => (
                            <MotionBox
                                component="section"
                                key={section.id}
                                id={section.id}
                                className="csSection"
                                variants={sectionVariants}
                                initial="hidden"
                                whileInView="visible"
                                viewport={sectionViewport}
                            >
                                <Typography component="h2" className="subheader">{section.title}</Typography>
                                {section.blocks.map((block, i) => (
                                    <CaseStudyBlockView
                                        key={i}
                                        block={block}
                                        onOpenImage={(images, index) => setViewer({ images, index })}
                                    />
                                ))}
                            </MotionBox>
                        ))}
                    </Stack>
                </Grid>
            </Grid>

            {viewer && <ImageViewer viewer={viewer} onChange={setViewer} />}
        </Box>
    );
}

export default ProjectCaseStudyTemplate;
