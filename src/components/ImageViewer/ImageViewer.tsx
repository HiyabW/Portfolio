import React, { useEffect } from "react";
import { createPortal } from "react-dom";

import "./ImageViewer.css";

export type ViewerImage = { src: string; alt: string };
export type Viewer = { images: ViewerImage[]; index: number };

/** Full-screen pictures, with arrows and arrow keys to move between them. */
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

    const turn = (by: number) => (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange({ images, index: index + by });
    };

    // On the body, so it covers the menu and is not held inside the page's column
    return createPortal(
        <div className="viewer" onClick={() => onChange(null)} role="dialog" aria-modal="true" aria-label="Image viewer">
            <img src={image.src} alt={image.alt} onClick={(e) => e.stopPropagation()} />
            <button type="button" className="viewerClose" onClick={() => onChange(null)} aria-label="Close" autoFocus>
                <svg viewBox="0 0 16 16"><path d="m4 4 8 8M12 4l-8 8" /></svg>
            </button>
            {images.length > 1 && (
                <div className="viewerBar" onClick={(e) => e.stopPropagation()}>
                    <button type="button" disabled={index === 0} onClick={turn(-1)} aria-label="Previous image">
                        <svg viewBox="0 0 16 16"><path d="M10 3 5 8l5 5" /></svg>
                    </button>
                    <span>{index + 1} / {images.length}</span>
                    <button type="button" disabled={index === images.length - 1} onClick={turn(1)} aria-label="Next image">
                        <svg viewBox="0 0 16 16"><path d="m6 3 5 5-5 5" /></svg>
                    </button>
                </div>
            )}
        </div>,
        document.body
    );
}

export default ImageViewer;
