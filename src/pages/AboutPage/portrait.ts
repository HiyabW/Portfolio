/** The photo at the top of About. The menu's photo grows into it, so it has to be there when the page opens. */
export const PORTRAIT = "/images/aboutMe.webp";

/** The same photo, small and blurred. It sits behind the real one, so a slow connection shows a soft picture instead of a gap. */
export const PORTRAIT_BLUR = "data:image/webp;base64,UklGRhoDAABXRUJQVlA4IA4DAAAwIgCdASp4AIAAPr1SnUynJSKiOnqLoOAXiWUAxJUGuxncH82S06r6YDyHp+zpzqtvnWKfdn5vAjgDLzPJQcVCltWZOE78R0vlwsTxe5pesg3nvAtlrznakIrJ6n0WWzaxjZhEcX+3tsVAZbynzhusDrC+gckWfOFYwYT204+ypl0mwpDaP+f5EyGA7K+p4qzRYauooCcF6lsvWga2RhJeGfJAg8IsyUf/nSVc5XYSxSZzaO2xQ/tO04PlDaCYVQZu5XZhAMbUnJQTi9sCu80t2gGV65ccdWLdE90bxGJ9+2dKlXnabjqwx/YocXcGnQNAfAtlEMw++6Y/lBc3uSFBlB1e1XR3Ny9FXjDRK/FY3voxkCqotCIBcAAA/p1xqh6tYAfeOz5f1s3XVMw0PnrNlNEGYDF4Y+DO5z3CpVT2pP3sj+xNSkGzKSi5AV+cKWzgrCUZ3w167JcfEmWPIw0kWfLtpT/TC18jMu4hoDdjG9d+gv4NA7Kvk7L/YuQZ8pICVxdARjabJbfjyXdN9kTMqFZ8TBYlOLriLl64z8h+dXECexyOwZrqG318UYDVAzaKXVc9qdNkOSSOEkAramPw0LM8eXGbU3GL4oIqyowPwMWgOU974H7iiXRYdPYoax380GBaQPeMnv65Ka89D28fHdJnJQ9/Kkant7Fl/im6FWQ9yIAbzwestcbQ2lhJJfIzKA2EcLQyPhBfJzFqaLUy4u/11b4anq2sZZoUUifKViiuOWOhK30tBrTUtNdML1ZnwXFzynxUcMvW5DGZ+QVxjeMEKIKvkUQZvfwl9ChppUgdbViWOawkcIHvSe0Bmb1dxhhy/iAWJkPXgYYj3jOeTUcC+Tyl0yDAHhcCdmEmuci/ucSRwDairL0e0IHPGI1krJ5xb0m30WY/A0TmxLXkFjLS/PQevMWATXbcG283rcCD4On0IEvudRcwS/zqXI4rrC7fd/7rBNLOSYB8OkpBAPqmp3z311d7KCGeWcPjTbFGYRnK6xNjJjR9geqfJuwRul5VG038C991ADmQAA==";

// Kept, so the browser doesn't drop the picture before it is needed
let early: HTMLImageElement | null = null;

/** Asks for the portrait before About is opened. Safe to call often. */
export const loadPortrait = () => {
    if (early) return;
    const image = (early = new Image());
    image.onerror = () => { early = null; }; // the next call tries again
    image.src = PORTRAIT;
};
