import React, { useEffect, useState } from "react";
import { WifiOff, Wifi } from "lucide-react";

/**
 * FEAT-10: Shows a banner when the user goes offline.
 * Disappears automatically once connectivity is restored.
 */
export const OfflineBanner: React.FC = () => {
  const [offline, setOffline] = useState(!navigator.onLine);
  const [justCameBack, setJustCameBack] = useState(false);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => {
      setOffline(false);
      setJustCameBack(true);
      setTimeout(() => setJustCameBack(false), 3000);
    };
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  if (!offline && !justCameBack) return null;

  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-2 px-4 py-2.5 rounded-[6px] shadow-lg text-[13px] font-bold animate-in slide-in-from-bottom-4 duration-300 ${
        offline ? "bg-rose-600 text-white" : "bg-emerald-600 text-white"
      }`}
    >
      {offline ? (
        <>
          <WifiOff className="h-4 w-4" />
          You are offline — showing cached data
        </>
      ) : (
        <>
          <Wifi className="h-4 w-4" />
          Back online
        </>
      )}
    </div>
  );
};
