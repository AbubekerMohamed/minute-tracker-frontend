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
  stepIndex: number;
  setStepIndex: (index: number) => void;
}

const TourContext = createContext<TourContextType | undefined>(undefined);

const TOUR_ENABLED_KEY = "walkthrough_enabled";

export const TourProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [tourEnabled, setTourEnabledState] = useState<boolean>(() => {
    const saved = localStorage.getItem(TOUR_ENABLED_KEY);
    return saved !== null ? JSON.parse(saved) : false;
  });
  const [tourRunning, setTourRunning] = useState<boolean>(false);
  const [stepIndex, setStepIndex] = useState<number>(0);

  const setTourEnabled = useCallback((enabled: boolean) => {
    setTourEnabledState(enabled);
    localStorage.setItem(TOUR_ENABLED_KEY, JSON.stringify(enabled));
    if (enabled) {
      setStepIndex(0);
      setTourRunning(true);
    } else {
      setTourRunning(false);
    }
  }, []);

  const startTour = useCallback(() => {
    setStepIndex(0);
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
        stepIndex,
        setStepIndex,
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
