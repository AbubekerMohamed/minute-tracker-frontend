import React, { useCallback } from "react";
import { Joyride, CallBackProps, STATUS, ACTIONS } from "react-joyride";
import { useTour } from "../../contexts/TourContext";
import { tourSteps } from "./tourSteps";

const AppTour: React.FC = () => {
  const { tourRunning, stopTour, setTourEnabled, startTour } = useTour();

  const handleCallback = useCallback(
    (data: CallBackProps) => {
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

  return (
    <Joyride
      // key forces a full remount / restart whenever the tour is re-enabled
      key={tourRunning ? "running" : "stopped"}
      steps={tourSteps}
      run={tourRunning}
      continuous
      showProgress
      showSkipButton
      scrollToFirstStep
      disableScrolling={false}
      disableOverlayClose={false}
      spotlightClicks={false}
      callback={handleCallback}
      styles={{
        options: {
          primaryColor: "var(--color-primary, #0d9488)",
          backgroundColor: "#ffffff",
          arrowColor: "#ffffff",
          overlayColor: "rgba(0, 0, 0, 0.55)",
          textColor: "#1e293b",
          zIndex: 10000,
        },
        buttonNext: {
          backgroundColor: "var(--color-primary, #0d9488)",
          borderRadius: "6px",
          padding: "8px 18px",
          fontSize: "13px",
          fontWeight: 700,
        },
        buttonBack: {
          color: "var(--color-primary, #0d9488)",
          fontSize: "13px",
          fontWeight: 600,
        },
        buttonSkip: {
          color: "#94a3b8",
          fontSize: "12px",
        },
        tooltip: {
          borderRadius: "10px",
          padding: "20px 24px",
          maxWidth: 360,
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
        spotlight: {
          borderRadius: "8px",
        },
        buttonClose: {
          top: "12px",
          right: "12px",
        },
      }}
      locale={{
        back: "← Back",
        close: "✕",
        last: "Finish",
        next: "Next →",
        skip: "Skip tour",
      }}
    />
  );
};

export default AppTour;
