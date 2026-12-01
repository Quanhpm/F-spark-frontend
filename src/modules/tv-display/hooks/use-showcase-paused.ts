"use client";

import { useEffect, useState } from "react";

/** The showcase stops gliding while a group's details are open or the tab is hidden. */
export function useShowcasePaused(dialogOpen: boolean) {
  const [isDocumentVisible, setIsDocumentVisible] = useState(true);

  useEffect(() => {
    function handleVisibilityChange() {
      setIsDocumentVisible(document.visibilityState !== "hidden");
    }

    const kickoffTimer = window.setTimeout(handleVisibilityChange, 0);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearTimeout(kickoffTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return dialogOpen || !isDocumentVisible;
}
