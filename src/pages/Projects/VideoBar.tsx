import React, { RefObject, useEffect, useRef, useState } from "react";
import "./VideoBar.css";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const ARROW_STEP = 2; // seconds per arrow key

/** Play and pause, and a line to drag back and forth, along the bottom of a video. */
function VideoBar({ video, label }: { video: RefObject<HTMLVideoElement | null>; label: string }) {
    const line = useRef<HTMLInputElement>(null);
    const time = useRef<HTMLSpanElement>(null);
    const [playing, setPlaying] = useState(true);
    const [length, setLength] = useState(0);
    /** Where a drag wants to be. The video gets there one seek at a time. */
    const wanted = useRef<number | null>(null);
    const resume = useRef(false);
    const held = useRef(false);

    const draw = (t: number) => {
        const v = video.current;
        if (!v?.duration || !line.current || !time.current) return;
        line.current.value = String(t);
        line.current.style.setProperty("--played", `${(t / v.duration) * 100}%`);
        line.current.setAttribute("aria-valuetext", `${clock(t)} of ${clock(v.duration)}`);
        const text = clock(t);
        if (time.current.textContent !== text) time.current.textContent = text;
    };

    useEffect(() => {
        const v = video.current;
        if (!v) return;
        let frame = 0;
        const tick = () => {
            if (wanted.current === null) draw(v.currentTime);
            frame = v.paused ? 0 : requestAnimationFrame(tick);
        };
        const start = () => {
            if (!frame) frame = requestAnimationFrame(tick);
        };
        const onLength = () => {
            setLength(v.duration || 0);
            draw(v.currentTime);
        };
        const onPlay = () => {
            setPlaying(true);
            start();
        };
        // A drag holds the video still, which is not the visitor pausing it.
        const onPause = () => setPlaying(held.current && resume.current);
        const onSeeked = () => {
            const next = wanted.current;
            if (next === null) return draw(v.currentTime);
            if (Math.abs(next - v.currentTime) > 0.05) v.currentTime = next;
            else wanted.current = null;
        };
        const on = { loadedmetadata: onLength, durationchange: onLength, play: onPlay, pause: onPause, seeked: onSeeked };
        Object.entries(on).forEach(([name, f]) => v.addEventListener(name, f));
        if (v.readyState > 0) onLength();
        setPlaying(!v.paused);
        start();
        return () => {
            cancelAnimationFrame(frame);
            Object.entries(on).forEach(([name, f]) => v.removeEventListener(name, f));
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [video]);

    const seek = (t: number) => {
        const v = video.current;
        if (!v?.duration) return;
        // Stopping just short of the end keeps a drag to the edge from looping to the start.
        const to = Math.min(Math.max(t, 0), v.duration - 0.06);
        wanted.current = to;
        draw(to);
        if (!v.seeking) v.currentTime = to;
    };

    const hold = (e: React.PointerEvent) => {
        const v = video.current;
        if (!v || e.button > 0) return;
        held.current = true;
        resume.current = !v.paused;
        v.pause();
        const release = () => {
            window.removeEventListener("pointerup", release);
            window.removeEventListener("pointercancel", release);
            held.current = false;
            if (resume.current) v.play().catch(() => setPlaying(false));
        };
        window.addEventListener("pointerup", release);
        window.addEventListener("pointercancel", release);
    };

    const toggle = () => {
        const v = video.current;
        if (!v) return;
        if (v.paused) v.play().catch(() => setPlaying(false));
        else v.pause();
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
        const v = video.current;
        if (!v) return;
        const from = wanted.current ?? v.currentTime;
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") seek(from - ARROW_STEP);
        else if (e.key === "ArrowRight" || e.key === "ArrowUp") seek(from + ARROW_STEP);
        else if (e.key === " ") toggle();
        else return;
        e.preventDefault();
    };

    return (
        <div className="videoBar" role="group" aria-label={`${label} controls`}>
            <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d={playing ? "M5.5 4h3v12h-3zM11.5 4h3v12h-3z" : "M6.5 3.6v12.8L16.5 10z"} />
                </svg>
            </button>
            <input
                ref={line}
                type="range"
                min={0}
                max={length || 1}
                step="any"
                defaultValue={0}
                aria-label="Position in the video"
                onPointerDown={hold}
                onInput={(e) => seek(Number(e.currentTarget.value))}
                onKeyDown={onKeyDown}
            />
            <span className="videoTime" aria-hidden="true">
                <span ref={time}>0:00</span> / {clock(length)}
            </span>
        </div>
    );
}

export default VideoBar;
