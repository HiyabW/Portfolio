import React from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { motion } from "framer-motion";

import type {
    CaseStudyBlock,
    ImageItem,
    ImagesBlock,
    PersonaBlock,
} from "./projectCaseStudyTypes.ts";

const MotionBox = motion(Box);
const MotionStack = motion(Stack);

const listContainerVariants = {
    hidden: {},
    visible: {
        transition: { staggerChildren: 0.07, delayChildren: 0.05 },
    },
};

const listItemVariants = {
    hidden: { y: 10, opacity: 0 },
    visible: {
        y: 0,
        opacity: 1,
        transition: { duration: 0.25, ease: "easeOut" as const },
    },
};

const listMotion = {
    variants: listContainerVariants,
    initial: "hidden",
    whileInView: "visible",
    viewport: { once: true, amount: 0.1 },
} as const;

type OpenImage = (images: ImageItem[], index: number) => void;

function Chips({ items }: { items: string[] }) {
    return (
        <ul className="csChips">
            {items.map((item) => <li key={item}>{item}</li>)}
        </ul>
    );
}

function Images({ block, onOpen }: { block: ImagesBlock; onOpen: OpenImage }) {
    return (
        <Box className="csMediaBlock">
            {block.label && <Typography className="csVideoLabel">{block.label}</Typography>}
            <Box className={`csImages csImages-${block.layout}`}>
                {block.images.map((image, i) => (
                    <figure key={image.src} className="csFigure">
                        <button
                            type="button"
                            className="csFigureButton"
                            onClick={() => onOpen(block.images, i)}
                            aria-label={`View larger: ${image.alt}`}
                        >
                            <img src={image.src} alt={image.alt} loading="lazy" />
                        </button>
                        {image.caption && <figcaption className="csCaption">{image.caption}</figcaption>}
                    </figure>
                ))}
            </Box>
        </Box>
    );
}

function PersonaList({ title, items, tone }: { title: string; items: string[]; tone: string }) {
    return (
        <Box className="csPersonaBlock">
            <Typography component="h3" className="csPersonaBlockTitle">{title}</Typography>
            <MotionStack spacing={1.5} className="csPersonaList" {...listMotion}>
                {items.map((item) => (
                    <MotionBox key={item} className={`csPersonaListItem ${tone}`} variants={listItemVariants}>
                        <Typography className="skillsBadges">{item}</Typography>
                    </MotionBox>
                ))}
            </MotionStack>
        </Box>
    );
}

function Persona({ block }: { block: PersonaBlock }) {
    return (
        <Box className="csPersonaLayout">
            <Box className="csPersonaLeft">
                <Box className="csPersonaImageContainer">
                    <img
                        src={block.imageSrc}
                        alt={`${block.name} persona`}
                        loading="lazy"
                        className="csPersonaImage"
                    />
                </Box>
                <Typography component="h3" className="csPersonaName">{block.name}</Typography>
                <Box className="csPersonaSynopsisRows">
                    {block.synopsis.map((item) => (
                        <Box key={item.text} className="csPersonaSynopsisRow">
                            <span className="csPersonaSynopsisIcon" aria-hidden="true">{item.icon}</span>
                            <Typography className="csPersonaSynopsis">{item.text}</Typography>
                        </Box>
                    ))}
                </Box>
            </Box>
            <Box className="csPersonaRight">
                <PersonaList title="Goal" items={block.goals} tone="goals" />
                <PersonaList title="Pain points" items={block.painPoints} tone="painPoints" />
            </Box>
        </Box>
    );
}

function CaseStudyBlockView({ block, onOpenImage }: { block: CaseStudyBlock; onOpenImage: OpenImage }) {
    switch (block.type) {
        case "text":
            return <Typography className="csText">{block.text}</Typography>;

        case "facts":
            return (
                <dl className="csFacts">
                    {block.items.map((item) => (
                        <div key={item.label} className="csFact">
                            <dt>{item.label}</dt>
                            <dd>{item.value}</dd>
                        </div>
                    ))}
                </dl>
            );

        case "stats":
            return (
                <Box className="csStats">
                    {block.items.map((item) => (
                        <Box key={item.label} className="csStat">
                            <Typography className="csStatValue">{item.value}</Typography>
                            <Typography className="csStatLabel">{item.label}</Typography>
                        </Box>
                    ))}
                </Box>
            );

        case "steps":
            return (
                <MotionBox component="ol" className="csSteps" {...listMotion}>
                    {block.items.map((item, i) => (
                        <MotionBox component="li" key={item.title} className="csStep" variants={listItemVariants}>
                            <span className="csStepNumber" aria-hidden="true">{i + 1}</span>
                            <Box>
                                <Typography component="h3" className="csCardTitle">{item.title}</Typography>
                                <Typography className="csCardText">{item.desc}</Typography>
                                {item.outputs && <Chips items={item.outputs} />}
                            </Box>
                        </MotionBox>
                    ))}
                </MotionBox>
            );

        case "rows":
            return (
                <MotionStack spacing={2} {...listMotion}>
                    {block.items.map((item) => (
                        <MotionBox key={item.title} className="csHelpsItem" variants={listItemVariants}>
                            <Typography component="h3" className="csHelpsTitle">{item.title}</Typography>
                            <Box className="csHelpsBody">
                                <Typography className="csHelpsDesc">{item.desc}</Typography>
                                {item.tags && <Chips items={item.tags} />}
                            </Box>
                        </MotionBox>
                    ))}
                </MotionStack>
            );

        case "cards":
            return (
                <MotionBox className="csCards" {...listMotion}>
                    {block.items.map((item) => (
                        <MotionBox key={item.title} className="csCard" variants={listItemVariants}>
                            <Typography component="h3" className="csCardTitle">{item.title}</Typography>
                            <Typography className="csCardText">{item.desc}</Typography>
                        </MotionBox>
                    ))}
                </MotionBox>
            );

        case "quote":
            return (
                <Box className="csQuote">
                    <Typography className="csVideoLabel">{block.label}</Typography>
                    <Typography className="csQuoteText">{block.text}</Typography>
                </Box>
            );

        case "breakdown":
            return (
                <MotionStack spacing={2} {...listMotion}>
                    {block.items.map((item) => (
                        <MotionBox key={item.title} className="csCard" variants={listItemVariants}>
                            <Typography component="h3" className="csCardTitle">{item.title}</Typography>
                            <dl className="csBreakdown">
                                {item.parts.map((part) => (
                                    <div key={part.label}>
                                        <dt>{part.label}</dt>
                                        <dd>{part.text}</dd>
                                    </div>
                                ))}
                            </dl>
                        </MotionBox>
                    ))}
                </MotionStack>
            );

        case "heading":
            return <Typography component="h3" className="csSubheading">{block.text}</Typography>;

        case "code":
            return (
                <Box className="csMediaBlock">
                    <Typography className="csVideoLabel">{block.label}</Typography>
                    <pre className="csCode" tabIndex={0}><code>{block.code}</code></pre>
                </Box>
            );

        case "images":
            return <Images block={block} onOpen={onOpenImage} />;

        case "video":
            return (
                <Box className="csMediaBlock">
                    <Typography className="csVideoLabel">{block.label}</Typography>
                    <video
                        src={block.src}
                        aria-label={block.alt}
                        className="csVideoBlock"
                        autoPlay
                        loop
                        muted
                        playsInline
                        controls
                    />
                </Box>
            );

        case "embed":
            return (
                <Box className="csMediaBlock">
                    <Typography className="csVideoLabel">{block.label}</Typography>
                    <Box className={block.shape === "video" ? "csOverviewVideoEmbed" : "csMockups csMockupsFigma"}>
                        <iframe
                            src={block.url}
                            title={block.title}
                            loading="lazy"
                            className={block.shape === "prototype" ? "csFigmaEmbed" : undefined}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                        />
                    </Box>
                </Box>
            );

        case "persona":
            return <Persona block={block} />;

        default:
            return null;
    }
}

export default CaseStudyBlockView;
