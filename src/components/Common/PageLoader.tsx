import React from "react";

/**
 * PageLoader — inline skeleton loader that renders *inside* the page content
 * area. Unlike AppLoader, this does NOT replace the full app layout (sidebar +
 * header stay visible), preventing the white-screen flicker on navigation.
 */
const PageLoader: React.FC = () => (
  <div
    className="flex flex-col gap-4 p-6 animate-pulse"
    role="status"
    aria-label="Loading…"
  >
    {/* Heading skeleton */}
    <div className="h-6  rounded bg-[var(--sheet-section-bg)] dark:bg-slate-700 w-1/3" />
    {/* Sub-line skeletons */}
    <div className="h-4 rounded bg-[var(--sheet-bg)] dark:bg-slate-700 w-2/3" />
    <div className="h-4 rounded bg-[var(--sheet-bg)] dark:bg-slate-700 w-1/2" />
    {/* Content block skeletons */}
    <div className="h-36 rounded-lg bg-[var(--sheet-bg)] dark:bg-slate-800 mt-2" />
    <div className="h-36 rounded-lg bg-[var(--sheet-bg)] dark:bg-slate-800" />
    <div className="h-36 rounded-lg bg-[var(--sheet-section-bg)] dark:bg-slate-800" />
    <span className="sr-only">Loading…</span>
  </div>
);

export default PageLoader;
