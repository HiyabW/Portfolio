import { useEffect } from "react";

/** Names the browser tab. Without a page name it shows the site's own title. */
export default function useTitle(page?: string) {
    useEffect(() => {
        document.title = page ? `${page} | Hiyab Woldegebriel` : "Hiyab Woldegebriel | Full Stack Developer";
    }, [page]);
}
