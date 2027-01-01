import * as React from "react";
import { useLocation } from "react-router-dom";
import { usePageTransition } from "../../context/TransitionContext.tsx";
import Navbar from "../../components/NavBar/Navbar.tsx";
import Footer from "../../components/Footer/Footer.tsx";
import useTitle from "../../components/useTitle.ts";
import { mountHero } from "./heroEngine.js";
import { projects } from "./projects.js";
import { loadGame } from "../Projects/loadGame.ts";
import "./HomePage.css";

// Where the page was scrolled to when a project was opened, for the browser's Back button
let leftAt: number | null = null;

function ProjectInfo({ project, onOpen }) {
  return (
    <article>
      <h2>
        {project.link ? (
          <a href={project.link} onClick={(e) => onOpen(e, project.link)}>{project.name}</a>
        ) : (
          project.name
        )}
      </h2>
      {project.featured && <p className="featured">Featured project</p>}
      <ul className="tags">
        {project.skills.map((skill) => <li key={skill}>{skill}</li>)}
      </ul>
      <p>{project.desc}</p>
      {project.note && <p className="note">{project.note}</p>}
    </article>
  );
}

// A technology in the intro. It lights up the cards that use it, if there are any.
function Tech({ children }: { children: string }) {
  const used = projects.some((p) => p.skills.includes(children) || p.alsoUses?.includes(children));
  return used ? <button type="button">{children}</button> : <b>{children}</b>;
}

function HomePage() {
  const { transitionTo } = usePageTransition();
  useTitle();
  const location = useLocation();
  const homeRef = React.useRef<HTMLDivElement>(null);
  const hero = React.useRef<any>(null);
  const [hi, setHi] = React.useState(false); // she winks with a peace sign while pointed at

  // After a tap there is no moving away, so she goes back by herself
  React.useEffect(() => {
    if (!hi || window.matchMedia("(hover: hover)").matches) return;
    const back = setTimeout(() => setHi(false), 1800);
    return () => clearTimeout(back);
  }, [hi]);

  // Before the first paint, so that nothing flashes ahead of the opening
  React.useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add("is-home");

    const toProjects = location.hash === "#projects";
    const internal = Boolean(location.state?.internalNav);
    const back = !internal && !toProjects ? leftAt : null;
    leftAt = null;
    hero.current = mountHero(homeRef.current, {
      projects,
      start: toProjects ? "projects" : back ?? undefined,
      opening: !internal && !toProjects && back === null,
    });

    return () => {
      hero.current.stop();
      hero.current = null;
      root.classList.remove("is-home");
    };
    // Set up once per visit to the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Once the page has settled, so that Tokyo Afterfall opens with its game in place
  React.useEffect(() => {
    const later = setTimeout(loadGame, 4000);
    return () => clearTimeout(later);
  }, []);

  const open = (e: React.MouseEvent<HTMLElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // new tab or window, as usual
    e.preventDefault();
    leftAt = window.scrollY;
    // The card is drawn by the engine, so a copy of it makes the trip. Without WebGL the cards are plain pictures.
    const copy = hero.current.copyCard();
    if (copy) document.body.append(copy);
    transitionTo(path, "project", copy ?? e.currentTarget.closest("li")?.querySelector("img"));
  };

  return (
    <div className="home" ref={homeRef}>
      <main>
        <div className="homeTrack">
          <div className="homeStage">
            <Navbar
              onLogo={() => hero.current.toTop()}
              onProjects={() => hero.current.toProjects()}
              onLeave={() => { leftAt = window.scrollY; }}
            />

            <div className="homeIntro">
              <h1 className="homeName" aria-label="Hiyab Woldegebriel">
                <span className="mask"><span>Hiyab</span></span>
                <span className="mask"><span>Woldegebriel</span></span>
                <span
                  className={hi ? "icon hi" : "icon"}
                  onPointerEnter={(e) => e.pointerType !== "touch" && setHi(true)}
                  onPointerLeave={(e) => e.pointerType !== "touch" && setHi(false)}
                  onClick={(e) => (e.nativeEvent as PointerEvent).pointerType === "touch" && setHi(!hi)}
                >
                  <span className="face">
                    <span className="head">
                      <img src="/images/home/hiyab.webp" alt="" width="560" height="479" />
                      <img className="hello" src="/images/home/hiyab-wink.webp" alt="" width="560" height="479" />
                    </span>
                    <img className="hello hand" src="/images/home/hiyab-hand.webp" alt="" width="560" height="479" />
                  </span>
                </span>
              </h1>
              <p className="role">Full Stack Developer @&nbsp;The&nbsp;Aerospace&nbsp;Corporation</p>
              <div className="said">
                4+ years building web apps with{" "}
                {["React", "Next.js", "TypeScript", "Node", "Python", "FastAPI", "PostgreSQL"].map((t) => (
                  <React.Fragment key={t}><span><Tech>{t}</Tech>,</span>{" "}</React.Fragment>
                ))}
                <Tech>Docker</Tech> and <span><Tech>Kubernetes</Tech>.</span>
              </div>
            </div>

            <div className="homeBar">
              <button type="button" className="prev" aria-label="Previous project"><svg viewBox="0 0 16 16"><path d="M10 3 5 8l5 5" /></svg></button>
              <div className="homeInfo">
                {projects.map((p) => <ProjectInfo key={p.name} project={p} onOpen={open} />)}
              </div>
              <button type="button" className="next" aria-label="Next project"><svg viewBox="0 0 16 16"><path d="m6 3 5 5-5 5" /></svg></button>
            </div>

            {/* The same projects as a plain scroller, shown only where WebGL is missing */}
            <ul className="homeList">
              {projects.map((p) => (
                <li key={p.name}>
                  <img src={p.img} alt="" />
                  <ProjectInfo project={p} onOpen={open} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default HomePage;
