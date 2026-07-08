import React, { useCallback, useEffect, useRef, useState } from "react";
import { Joyride, EventData, STATUS, ACTIONS, ButtonType } from "react-joyride";
import { useLocation } from "react-router-dom";
import { useTour } from "../../contexts/TourContext";
import { tourSteps } from "./tourSteps";
import {
  dashboardSteps,
  meetingsSteps,
  tasksSteps,
  reportsSteps,
  notificationsSteps,
  settingsSteps,
  profileSteps,
  groupsSteps,
  departmentsSteps,
} from "./pageTourSteps";
import type { Step } from "react-joyride";

// ── Route → page-specific steps ────────────────────────────────────────────
function getPageSteps(pathname: string): Step[] | null {
  if (pathname === "/" || pathname.startsWith("/dashboard"))
    return dashboardSteps;
  // list page only (not detail/edit pages)
  if (pathname === "/meetings") return meetingsSteps;
  if (pathname === "/tasks") return tasksSteps;
  if (pathname.startsWith("/reports")) return reportsSteps;
  if (pathname.startsWith("/notifications")) return notificationsSteps;
  if (pathname.startsWith("/settings")) return settingsSteps;
  if (pathname.startsWith("/profile")) return profileSteps;
  if (
    pathname.startsWith("/groups") &&
    !pathname.includes("/edit") &&
    !pathname.includes("/create")
  )
    return groupsSteps;
  if (pathname.startsWith("/departments")) return departmentsSteps;
  return null;
}

// ── Joyride options (moved from top-level props in v3) ──────────────────────
const TOUR_OPTIONS = {
  overlayColor: "rgba(0, 0, 0, 0.55)",
  primaryColor: "#0d9488",
  backgroundColor: "#ffffff",
  textColor: "#1e293b",
  arrowColor: "#ffffff",
  zIndex: 10000,
  showProgress: true,
  skipBeacon: true,
  overlayClickAction: "close" as const,
  buttons: ["back", "close", "primary", "skip"] as ButtonType[],
};

const TOUR_STYLES = {
  buttonPrimary: {
    backgroundColor: "#0d9488",
    borderRadius: "6px",
    padding: "8px 18px",
    fontSize: "13px",
    fontWeight: 700,
  },
  buttonBack: {
    color: "#0d9488",
    fontSize: "13px",
    fontWeight: 600,
  },
  buttonSkip: {
    color: "#94a3b8",
    fontSize: "12px",
  },
  buttonClose: {
    top: "12px",
    right: "12px",
  },
  tooltip: {
    borderRadius: "10px",
    padding: "20px 24px",
    maxWidth: "380px",
    boxShadow: "0 20px 60px rgba(0,0,0,0.18)",
  },
  tooltipTitle: {
    fontSize: "16px",
    fontWeight: 800,
    marginBottom: "8px",
    color: "#0f172a",
  },
  tooltipContent: {
    fontSize: "13px",
    lineHeight: "1.6",
    color: "#475569",
    padding: "4px 0 8px",
  },
  // spotlight uses SVGAttributes — rx for border-radius
  spotlight: { rx: "8" } as React.SVGAttributes<SVGPathElement>,
};

const TOUR_LOCALE = {
  back: "← Back",
  close: "✕",
  last: "Finish",
  next: "Next →",
  skip: "Skip",
};

// ── Component ───────────────────────────────────────────────────────────────
const AppTour: React.FC = () => {
  const { tourEnabled, tourRunning, stopTour, setTourEnabled, startTour } =
    useTour();
  const location = useLocation();

  const [activeSteps, setActiveSteps] = useState<Step[]>([]);
  // Incrementing key forces Joyride to remount cleanly on each new tour run
  const [tourKey, setTourKey] = useState(0);
  const isFirstLaunchRef = useRef(true);
  const prevPathRef = useRef(location.pathname);

  const launchSteps = useCallback(
    (steps: Step[]) => {
      if (!steps.length) return;
      setActiveSteps(steps);
      setTourKey((k) => k + 1);
      startTour();
    },
    [startTour],
  );

  // ── On mount: start if tour is already enabled ──────────────────────────
  useEffect(() => {
    if (!tourEnabled) return;
    const pageSteps = getPageSteps(location.pathname) ?? [];
    const isRoot =
      location.pathname === "/" || location.pathname.startsWith("/dashboard");
    const steps =
      isRoot && isFirstLaunchRef.current
        ? [...tourSteps, ...pageSteps]
        : pageSteps;
    isFirstLaunchRef.current = false;
    launchSteps(steps);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally runs once on mount

  // ── On navigation: trigger page-specific tour ───────────────────────────
  useEffect(() => {
    if (!tourEnabled) return;
    if (location.pathname === prevPathRef.current) return;
    prevPathRef.current = location.pathname;

    const t = setTimeout(() => {
      const pageSteps = getPageSteps(location.pathname);
      if (pageSteps && pageSteps.length) {
        launchSteps(pageSteps);
      }
    }, 450); // wait for DOM to settle after navigation
    return () => clearTimeout(t);
  }, [location.pathname, tourEnabled, launchSteps]);

  // ── Joyride callback ────────────────────────────────────────────────────
  const handleEvent = useCallback(
    (data: EventData) => {
      const { status, action } = data;

      if (
        status === STATUS.FINISHED ||
        status === STATUS.SKIPPED ||
        action === ACTIONS.CLOSE
      ) {
        stopTour();
        if (status === STATUS.SKIPPED || action === ACTIONS.CLOSE) {
          setTourEnabled(false);
        }
      }
    },
    [stopTour, setTourEnabled],
  );

  if (!tourRunning || activeSteps.length === 0) return null;

  return (
    <Joyride
      key={tourKey}
      steps={activeSteps}
      run={tourRunning}
      continuous
      scrollToFirstStep
      onEvent={handleEvent}
      options={TOUR_OPTIONS}
      styles={TOUR_STYLES}
      locale={TOUR_LOCALE}
    />
  );
};

export default AppTour;
