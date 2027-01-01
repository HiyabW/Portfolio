import Home from './pages/HomePage/HomePage.tsx';
import About from './pages/AboutPage/AboutPage.tsx';
import PadPalPage from './pages/Projects/PadPalPage.tsx';
import TokyoAfterfallPage from './pages/Projects/TokyoAfterfallPage.tsx';
import TokyoAfterfallPlayPage from './pages/Projects/TokyoAfterfallPlayPage.tsx';
import DocumentExplorerPage from './pages/Projects/DocumentExplorerPage.tsx';
import CapabilityPortfolioPage from './pages/Projects/CapabilityPortfolioPage.tsx';
import Navbar from './components/NavBar/Navbar.tsx';
import Footer from './components/Footer/Footer.tsx';
import TransitionOverlay from './components/TransitionOverlay/TransitionOverlay.tsx';
import { TransitionProvider } from './context/TransitionContext.tsx';
import { MotionConfig } from 'framer-motion';
import { Routes, Route, useLocation } from 'react-router-dom';

function App() {
  // The home page places the menu and footer itself
  const isHome = useLocation().pathname === '/';

  return (
    <MotionConfig reducedMotion="user">
      <TransitionProvider>
        <TransitionOverlay />
        {!isHome && <div className="dockBar"><Navbar /></div>}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/projects/padpal" element={<PadPalPage />} />
          <Route path="/projects/tokyoAfterfall" element={<TokyoAfterfallPage />} />
          <Route path="/projects/tokyoAfterfall/play" element={<TokyoAfterfallPlayPage />} />
          <Route path="/projects/documentExplorer" element={<DocumentExplorerPage />} />
          <Route path="/projects/capabilityPortfolio" element={<CapabilityPortfolioPage />} />
        </Routes>
        {!isHome && <Footer />}
      </TransitionProvider>
    </MotionConfig>
  );
}

export default App;
