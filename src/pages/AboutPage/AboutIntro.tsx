import React from "react";

import { Character, loadCharacter, STILL } from "./character.ts";

type Doing = "idle" | "matcha" | "painting";

function AboutIntro() {
    const [doing, setDoing] = React.useState<Doing>("idle");
    const [, setLoaded] = React.useState(Boolean(Character));

    React.useEffect(() => {
        let here = true;
        loadCharacter().then(() => here && setLoaded(Boolean(Character)));
        return () => { here = false; };
    }, []);

    // A word that has her do something: while it is pointed at or focused, or from one tap to the next on a touch screen
    const word = (does: Doing) => ({
        type: "button" as const,
        className: doing === does ? "on" : undefined,
        onPointerEnter: (e: React.PointerEvent) => e.pointerType !== "touch" && setDoing(does),
        onPointerLeave: (e: React.PointerEvent) => e.pointerType !== "touch" && setDoing("idle"),
        // A tap focuses the word too, but the click below answers it
        onFocus: (e: React.FocusEvent) => e.currentTarget.matches(":focus-visible") && setDoing(does),
        onBlur: () => setDoing("idle"),
        onClick: (e: React.MouseEvent) =>
            (e.nativeEvent as PointerEvent).pointerType === "touch" && setDoing(doing === does ? "idle" : does),
    });

    return (
        <header className="aboutIntro">
            <div className="aboutWords">
                <h1 className="pageTitle">
                    <span>
                        By day, I’m a software developer. In my free time, I’m a{" "}
                        <button {...word("matcha")}>matcha enthusiast</button> and I love to{" "}
                        <button {...word("painting")}>paint</button>.
                    </span>
                </h1>
                <p className="arrive">
                    I’m Hiyab, based in Los Angeles{"\u00a0"}☀️ with a soft spot for UI/UX. I also <a href="#photography">take photos</a>.
                </p>
            </div>
            <div className="aboutStage arrive">
                {Character
                    ? <Character className="aboutCharacter" state={doing} />
                    : <div className="aboutCharacter"><img src={STILL} alt="" /></div>}
            </div>
        </header>
    );
}

export default AboutIntro;
