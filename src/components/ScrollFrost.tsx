import React, { useEffect, useState } from "react";

import "./ScrollFrost.css";

/** A little frost along the bottom of the window, to say that the page goes on. It clears once `until` comes into view. */
function ScrollFrost({ until }: { until: string }) {
    const [clear, setClear] = useState(false);

    useEffect(() => {
        const end = document.querySelector(until);
        if (!end) return undefined;
        const seen = new IntersectionObserver(([entry]) => setClear(entry.isIntersecting || entry.boundingClientRect.top < 0));
        seen.observe(end);
        return () => seen.disconnect();
    }, [until]);

    return <div className={clear ? "scrollFrost clear" : "scrollFrost"} aria-hidden="true" />;
}

export default ScrollFrost;
