import React from "react";

import type { CaseStudyBlock, ImageItem, ImagesBlock, PersonaBlock } from "./projectCaseStudyTypes.ts";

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
        <div className="csMedia">
            {block.label && <p className="csLabel">{block.label}</p>}
            <div className={`csImages csImages-${block.layout}`}>
                {block.images.map((image, i) => (
                    <figure key={image.src}>
                        <button type="button" onClick={() => onOpen(block.images, i)} aria-label={`View larger: ${image.alt}`}>
                            <img src={image.src} alt={image.alt} loading="lazy" />
                        </button>
                        {image.caption && <figcaption>{image.caption}</figcaption>}
                    </figure>
                ))}
            </div>
        </div>
    );
}

function Persona({ block }: { block: PersonaBlock }) {
    return (
        <div className="csPersona">
            <div className="csPersonaWho">
                <img src={block.imageSrc} alt={`${block.name} persona`} loading="lazy" />
                <div>
                    <h3>{block.name}</h3>
                    {block.synopsis.map((item) => (
                        <p key={item.text}>
                            <span aria-hidden="true">{item.icon}</span>
                            {item.text}
                        </p>
                    ))}
                </div>
            </div>
            <dl className="csColumns">
                <div>
                    <dt>Goal</dt>
                    {block.goals.map((item) => <dd key={item}>{item}</dd>)}
                </div>
                <div>
                    <dt>Pain points</dt>
                    {block.painPoints.map((item) => <dd key={item}>{item}</dd>)}
                </div>
            </dl>
        </div>
    );
}

function CaseStudyBlockView({ block, onOpenImage }: { block: CaseStudyBlock; onOpenImage: OpenImage }) {
    switch (block.type) {
        case "text":
            return <p className="csText">{block.text}</p>;

        case "heading":
            return <h3 className="csSubheading">{block.text}</h3>;

        case "facts":
            return (
                <dl className="csFacts">
                    {block.items.map((item) => (
                        <div key={item.label}>
                            <dt>{item.label}</dt>
                            <dd>{item.value}</dd>
                        </div>
                    ))}
                </dl>
            );

        case "stats":
            return (
                <dl className="csStats">
                    {block.items.map((item) => (
                        <div key={item.label}>
                            <dt>{item.label}</dt>
                            <dd>{item.value}</dd>
                        </div>
                    ))}
                </dl>
            );

        case "steps":
            return (
                <ol className="csSteps">
                    {block.items.map((item, i) => (
                        <li key={item.title}>
                            <span className="csStepNumber" aria-hidden="true">{i + 1}</span>
                            <div>
                                <h3>{item.title}</h3>
                                <p>{item.desc}</p>
                                {item.outputs && <Chips items={item.outputs} />}
                            </div>
                        </li>
                    ))}
                </ol>
            );

        case "rows":
            return (
                <div className="csRows">
                    {block.items.map((item) => (
                        <div key={item.title}>
                            <h3>{item.title}</h3>
                            <div>
                                <p>{item.desc}</p>
                                {item.tags && <Chips items={item.tags} />}
                            </div>
                        </div>
                    ))}
                </div>
            );

        case "cards":
            return (
                <div className="csCards">
                    {block.items.map((item) => (
                        <div key={item.title} className="csPanel">
                            <h3>{item.title}</h3>
                            <p>{item.desc}</p>
                        </div>
                    ))}
                </div>
            );

        case "quote":
            return (
                <figure className="csQuote">
                    <figcaption className="csLabel">{block.label}</figcaption>
                    <blockquote>{block.text}</blockquote>
                </figure>
            );

        case "breakdown":
            return (
                <div className="csBreakdowns">
                    {block.items.map((item) => (
                        <div key={item.title} className="csPanel">
                            <h3>{item.title}</h3>
                            <dl className="csColumns">
                                {item.parts.map((part) => (
                                    <div key={part.label}>
                                        <dt>{part.label}</dt>
                                        <dd>{part.text}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    ))}
                </div>
            );

        case "code":
            return (
                <div className="csMedia">
                    <p className="csLabel">{block.label}</p>
                    <pre className="csCode" tabIndex={0}><code>{block.code}</code></pre>
                </div>
            );

        case "images":
            return <Images block={block} onOpen={onOpenImage} />;

        case "video":
            return (
                <div className="csMedia">
                    <p className="csLabel">{block.label}</p>
                    <video src={block.src} aria-label={block.alt} className="csVideo" autoPlay loop muted playsInline controls />
                </div>
            );

        case "embed":
            return (
                <div className="csMedia">
                    <p className="csLabel">{block.label}</p>
                    <iframe
                        src={block.url}
                        title={block.title}
                        loading="lazy"
                        className={`csEmbed csEmbed-${block.shape}`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                    />
                </div>
            );

        case "persona":
            return <Persona block={block} />;

        default:
            return null;
    }
}

export default CaseStudyBlockView;
