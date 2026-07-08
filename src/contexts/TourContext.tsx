import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from "react";

interface TourContextType {
  tourEnabled: boolean;
  setTourEnabled: (enabled: boolean) => void;
  tourRunning: boolean;
  startTour: () => void;
  stopTour: () => void;
}

const TourContext = createContext<TourContextType | undefined>(undefined);

const TOUR_ENABLED_KEY = "walkthrough_enabled";

export const TourProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [tourEnabled, setTourEnabledState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(TOUR_ENABLED_KEY);
      return saved !== null ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  const [tourRunning, setTourRunning] = useState<boolean>(false);

  const setTourEnabled = useCallback((enabled: boolean) => {
    setTourEnabledState(enabled);
    try {
      localStorage.setItem(TOUR_ENABLED_KEY, JSON.stringify(enabled));
    } catch {
      // ignore storage errors
    }
    // Start or stop immediately when toggled
    setTourRunning(enabled);
  }, []);

  const startTour = useCallback(() => {
    setTourRunning(true);
  }, []);

  const stopTour = useCallback(() => {
    setTourRunning(false);
  }, []);

  return (
    <TourContext.Provider
      value={{
        tourEnabled,
        setTourEnabled,
        tourRunning,
        startTour,
        stopTour,
      }}
    >
      {children}
    </TourContext.Provider>
  );
};

export const useTour = () => {
  const context = useContext(TourContext);
  if (context === undefined) {
    throw new Error("useTour must be used within a TourProvider");
  }
  return context;
};
