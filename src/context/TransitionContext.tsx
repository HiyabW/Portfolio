import React, { createContext, useCallback, useContext, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { HEADSHOT, loadCharacter } from '../pages/AboutPage/character.ts';
import { loadGame } from '../pages/Projects/loadGame.ts';
import './transitions.css';

/**
 * project  the picture that was clicked grows into the top of the project's page
 * about    the face in the menu grows, and turns out to be the whole character
 * fade     everything else
 */
type Look = 'project' | 'about' | 'fade';
type TransitionTo = (path: string, look?: Look, from?: HTMLElement | null) => void;

const LANDS_ON: Partial<Record<Look, string>> = {
    project: '.csHeroMedia > video, .csHeroMedia .taGameStage',
    about: '.aboutIntro img',
};

const TOKYO = '/projects/tokyoAfterfall';

const TransitionContext = createContext<TransitionTo | null>(null);

const atMost = (ms: number, work?: Promise<unknown>) =>
    Promise.race([Promise.resolve(work).catch(() => {}), new Promise((done) => setTimeout(done, ms))]);

/** The picture is shown the moment the page appears, so it has to be there. */
const loaded = (src?: string | null) => {
    if (!src) return undefined;
    const image = new Image();
    image.src = src;
    return image.decode();
};

export function TransitionProvider({ children }: { children: React.ReactNode }) {
    const navigate = useNavigate();
    const location = useLocation();
    const arrived = useRef<(() => void) | null>(null);
    const running = useRef<object | null>(null);

    // Runs once the new page is in the document
    useLayoutEffect(() => {
        arrived.current?.();
        arrived.current = null;
    }, [location.key]);

    const transitionTo = useCallback<TransitionTo>((path, look = 'fade', from) => {
        if (path === TOKYO) loadGame();

        const open = async () => {
            if (path === '/about') await atMost(600, loadCharacter());
            const onPage = new Promise<void>((done) => { arrived.current = done; });
            navigate(path, { state: { internalNav: true } });
            await atMost(1500, onPage);
            // The home page chooses its own starting point
            if (!path.startsWith('/#') && path !== '/') window.scrollTo({ top: 0, behavior: 'instant' });
        };

        if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            if (from?.dataset.copy) from.remove();
            open();
            return;
        }

        const root = document.documentElement;
        const me = (running.current = {});
        let landing: HTMLElement | null = null;
        root.dataset.look = look;
        if (from) {
            const { left, top, width, height } = from.getBoundingClientRect();
            if (look === 'about') {
                // Where her whole picture would be if the face in the menu were a hole that shows part of it
                const [x, y, w, h] = HEADSHOT;
                const [fullWidth, fullHeight] = [width / w, height / h];
                root.style.setProperty('--whole-x', `${left - x * fullWidth}px`);
                root.style.setProperty('--whole-y', `${top - y * fullHeight}px`);
                root.style.setProperty('--whole-w', `${fullWidth}px`);
                root.style.setProperty('--whole-h', `${fullHeight}px`);
                root.style.setProperty('--hole', [y, 1 - x - w, 1 - y - h, x].map((part) => `${part * 100}%`).join(' '));
            }
            from.style.viewTransitionName = 'picture';
        }

        const change = document.startViewTransition(async () => {
            if (from) from.style.viewTransitionName = '';
            await open();
            if (from?.dataset.copy) from.remove();
            const target = LANDS_ON[look];
            landing = target && from ? document.querySelector<HTMLElement>(target) : null;
            if (!landing) return;
            // It arrives by growing, not with the rest of the page
            landing.closest<HTMLElement>('.arrive')?.style.setProperty('animation', 'none');
            landing.style.viewTransitionName = 'picture';
            await atMost(look === 'about' ? 800 : 250, loaded(landing.getAttribute('poster') ?? landing.getAttribute('src')));
        });
        change.ready.catch(() => {}); // skipped, for example in a hidden tab: the page still changes
        change.finished.catch(() => {}).finally(() => {
            if (landing) landing.style.viewTransitionName = '';
            if (running.current === me) delete root.dataset.look;
        });
    }, [navigate]);

    return <TransitionContext.Provider value={transitionTo}>{children}</TransitionContext.Provider>;
}

export function usePageTransition() {
    const transitionTo = useContext(TransitionContext);
    if (!transitionTo) throw new Error('usePageTransition must be used within TransitionProvider');
    return { transitionTo };
}
