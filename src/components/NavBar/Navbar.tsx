import React from "react";
import { useLocation } from "react-router-dom";
import { usePageTransition } from "../../context/TransitionContext.tsx";

import { loadCharacter } from "../../pages/AboutPage/character.ts";
import { useAway } from "./useAway";
import "./Navbar.css";

const RESUME = "https://drive.google.com/file/d/1FfE7ADeQH9Zn20GMBc1hPOQTqTLzfaE8/view?usp=sharing";
const LINKEDIN = "https://www.linkedin.com/in/hiyab-woldegebriel/";
const EMAIL = "hiyabwoldegebriel@gmail.com";

// Each copy on the page needs its own gradient: one inside a hidden icon doesn't paint
function LinkedInArt() {
    const id = React.useId();
    return (
        <svg viewBox="0 0 40 34">
            <defs>
                <linearGradient id={id} x2="0" y2="1">
                    <stop stopColor="#2f86dc" />
                    <stop offset="1" stopColor="#0a66c2" />
                </linearGradient>
            </defs>
            <rect x="4.500" y="1.500" width="31" height="31" rx="7.500" fill={`url(#${id})`} />
            <circle cx="13" cy="10.200" r="2.400" fill="#fff" />
            <path
                d="M13 15v10.500M19.200 25.500V15M19.200 20c0-2.300 1.500-3.500 3.500-3.500s3.600 1.200 3.600 3.800v5.200"
                fill="none"
                stroke="#fff"
                strokeWidth="3.800"
            />
        </svg>
    );
}

const MailArt = () => (
    <svg viewBox="0 0 40 34">
        <rect x="2.500" y="4" width="35" height="26" rx="4" fill="#fff" stroke="#0000001f" />
        <path d="M2.500 9v17a4 4 0 0 0 4 4H10V14.500z" fill="#4285f4" />
        <path d="M37.500 9v17a4 4 0 0 1-4 4H30V14.500z" fill="#34a853" />
        <path d="M30 14.500 37.500 9V8a4 4 0 0 0-6.400-3.200L30 5.700z" fill="#fbbc04" />
        <path d="M10 14.500 2.500 9V8a4 4 0 0 1 6.400-3.200L20 13.100l11.100-8.300L30 14.500 20 22z" fill="#ea4335" />
    </svg>
);

// On phones LinkedIn and Email share one place in the menu, which opens to show both
function Contact({ away }: { away: boolean }) {
    const [open, setOpen] = React.useState(false);
    const box = React.useRef<HTMLDivElement>(null);
    const button = React.useRef<HTMLButtonElement>(null);

    React.useEffect(() => {
        if (away) setOpen(false);
    }, [away]);

    React.useEffect(() => {
        if (!open) return;
        const outside = (e: Event) => {
            if (!box.current?.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            setOpen(false);
            button.current?.focus();
        };
        document.addEventListener("pointerdown", outside);
        document.addEventListener("focusin", outside);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", outside);
            document.removeEventListener("focusin", outside);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    return (
        <div className="contact" ref={box}>
            <button
                ref={button}
                type="button"
                aria-expanded={open}
                aria-controls="contactLinks"
                onClick={() => setOpen(!open)}
            >
                <i className="art pair" aria-hidden="true">
                    <LinkedInArt />
                    <MailArt />
                </i>
                <span>Contact</span>
            </button>
            <div id="contactLinks" className={open ? "sheet open" : "sheet"} onClick={() => setOpen(false)}>
                <a href={LINKEDIN} target="_blank" rel="noreferrer">
                    <i className="art" aria-hidden="true">
                        <LinkedInArt />
                    </i>
                    LinkedIn
                </a>
                <a href={`mailto:${EMAIL}`}>
                    <i className="art" aria-hidden="true">
                        <MailArt />
                    </i>
                    Email
                </a>
            </div>
        </div>
    );
}

interface NavbarProps {
    // The home page scrolls itself instead of changing page
    onLogo?: () => void;
    onProjects?: () => void;
    onLeave?: () => void;
}

function Navbar({ onLogo, onProjects, onLeave }: NavbarProps) {
    const { pathname } = useLocation();
    const { transitionTo } = usePageTransition();
    const away = useAway(pathname);

    // Once this page has what it needs, get the character on About ready
    React.useEffect(() => {
        const load = () => { loadCharacter(); };
        if (document.readyState === "complete") return load();
        window.addEventListener("load", load);
        return () => window.removeEventListener("load", load);
    }, []);

    const to = (path: string, here?: () => void) => (e: React.MouseEvent<HTMLElement>) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return; // new tab or window, as usual
        e.preventDefault();
        if (here) return here();
        if (path === pathname) return window.scrollTo(0, 0);
        onLeave?.();
        if (path === "/about") transitionTo(path, "about", e.currentTarget.querySelector<HTMLElement>(".me"));
        else transitionTo(path);
    };

    return (
        <header className={away ? "dock away" : "dock"}>
            <a className="logo" href="/" aria-label="Hiyab Woldegebriel, home" onClick={to("/", onLogo)}>
                <img className="on-light" src="/images/home/logo-nav-black.png" alt="" width="206" height="176" />
                <img className="on-dark" src="/images/home/logo-nav-white.png" alt="" width="206" height="176" />
            </a>
            <nav>
                <a href="/#projects" onClick={to("/#projects", onProjects)}>
                    <i className="art folder" aria-hidden="true">
                        <svg viewBox="0 0 40 34">
                            <path
                                d="M3 6a3.500 3.500 0 0 1 3.500-3.500h7.200c1 0 1.900.4 2.600 1.100l1.300 1.300c.6.6 1.400.9 2.200.9h13.700A3.500 3.500 0 0 1 37 9.300V28H3z"
                                fill="#7fb9f2"
                            />
                        </svg>
                        <img src="/images/home/tokyo.jpg" alt="" style={{ objectPosition: "0 50%" }} />
                        <img src="/images/home/tokyo.jpg" alt="" />
                        <img src="/images/home/padpal.jpg" alt="" />
                        <svg viewBox="0 0 40 34">
                            <defs>
                                <linearGradient id="dockFront" x2="0" y2="1">
                                    <stop stopColor="#b4dafd" />
                                    <stop offset="1" stopColor="#97c9fa" />
                                </linearGradient>
                            </defs>
                            <rect x="3" y="8.500" width="34" height="23.500" rx="3.200" fill="url(#dockFront)" />
                            <path d="M5.500 9h29" stroke="#fff" strokeOpacity=".75" strokeLinecap="round" />
                            <path d="M3.400 28.700h33.200" stroke="#5f9fe0" strokeOpacity=".35" strokeWidth=".8" />
                        </svg>
                    </i>
                    <span>Projects</span>
                </a>
                <a
                    href="/about"
                    aria-current={pathname === "/about" ? "page" : undefined}
                    onClick={to("/about")}
                    onPointerEnter={loadCharacter}
                    onPointerDown={loadCharacter}
                    onFocus={loadCharacter}
                >
                    <i className="art" aria-hidden="true">
                        <img className="me" src="/images/home/me.jpg" alt="" width="168" height="168" />
                    </i>
                    <span>About</span>
                </a>
                <a href={RESUME} target="_blank" rel="noreferrer">
                    <i className="art" aria-hidden="true">
                        <svg viewBox="0 0 40 34">
                            <path d="M12 1h11.500L31 8.500V30a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3z" fill="#fff" />
                            <path
                                d="M12 1h11.500L31 8.500V30a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3z"
                                fill="none"
                                stroke="#0000001f"
                            />
                            <path d="M23.500 1 31 8.500h-5a2.500 2.500 0 0 1-2.500-2.500z" fill="#d3d3da" />
                            <path
                                d="M13.500 9.500h6M13.500 15h13M13.500 19.500h13M13.500 24h8"
                                stroke="#a9a9b3"
                                strokeWidth="2"
                                strokeLinecap="round"
                            />
                        </svg>
                    </i>
                    <span>Resume</span>
                </a>
                <a className="onWide" href={LINKEDIN} target="_blank" rel="noreferrer">
                    <i className="art" aria-hidden="true">
                        <LinkedInArt />
                    </i>
                    <span>LinkedIn</span>
                </a>
                <a className="onWide" href={`mailto:${EMAIL}`} title={EMAIL}>
                    <i className="art" aria-hidden="true">
                        <MailArt />
                    </i>
                    <span>Email</span>
                </a>
                <Contact away={away} />
            </nav>
        </header>
    );
}

export default Navbar;
