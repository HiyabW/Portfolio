import { useEffect, useLayoutEffect, useState } from 'react';

const DOWN = 24; // px of scrolling down before the menu goes
const UP = 10; // and up before it comes back

// Scrolling the page does by itself (the home carousel settling, or stepping) says nothing about what the reader wants
let ownUntil = 0;
export const ownScroll = ms => {
  ownUntil = performance.now() + ms;
};

/** True while the menu should be out of the way: on the way down a page, until the reader scrolls up. */
export function useAway(page) {
  const [away, setAway] = useState(false);

  useLayoutEffect(() => setAway(false), [page]);

  useEffect(() => {
    let last = window.scrollY,
      travelled = 0;
    const onScroll = () => {
      const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight)); // without the bounce at either end
      const by = y - last;
      last = y;
      if (y < 60) {
        travelled = 0;
        return setAway(false);
      }
      const jumped = Math.abs(by) > window.innerHeight * 0.6; // a link or the Back button
      if (jumped || performance.now() < ownUntil) {
        travelled = 0;
        return;
      }
      travelled = by * travelled < 0 ? by : travelled + by;
      if (travelled > DOWN) setAway(true);
      else if (travelled < -UP) setAway(false);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return away;
}
