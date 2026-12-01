/**
 * src/layout/AppLayout.jsx
 * ------------------------------------------------------------------
 * The shared shell for every page: Header on top, Sidebar on the
 * left, page content on the right via <Outlet/> (react-router-dom's
 * "render whichever nested route matched, right here" placeholder).
 *
 * The sidebar's open/closed state lives HERE (not inside Sidebar
 * itself), because the Header needs to render the toggle button that
 * controls it - "lifting state up" to the nearest common parent is a
 * standard React pattern whenever two sibling components need to
 * share one piece of state.
 */

import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header.jsx';
import Sidebar from './Sidebar.jsx';
import './AppLayout.css';

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);
  const contentRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return undefined;

    const updateScrollProgress = () => {
      const scrollableHeight = content.scrollHeight - content.clientHeight;
      const nextProgress = scrollableHeight > 0
        ? (content.scrollTop / scrollableHeight) * 100
        : 0;
      setScrollProgress(Math.min(100, Math.max(0, nextProgress)));
    };

    content.scrollTop = 0;
    setScrollProgress(0);
    updateScrollProgress();
    content.addEventListener('scroll', updateScrollProgress, { passive: true });
    window.addEventListener('resize', updateScrollProgress);

    return () => {
      content.removeEventListener('scroll', updateScrollProgress);
      window.removeEventListener('resize', updateScrollProgress);
    };
  }, [location.pathname, location.search, location.hash]);

  return (
    <div className="app-shell">
      <Header
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        scrollProgress={scrollProgress}
      />
      <div className={`app-body ${sidebarOpen ? 'app-body--sidebar-open' : 'app-body--sidebar-closed'}`}>
        <Sidebar open={sidebarOpen} />
        <main ref={contentRef} className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
