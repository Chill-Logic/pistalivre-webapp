import { useEffect } from "react";
import { startClientSignals } from "@/helpers/client-signals";

/**
 * Starts measuring how the public form is filled as soon as the screen opens
 * (no permission prompt). The services send the snapshot on submit.
 */
export function useClientSignals() {
  useEffect(() => {
    startClientSignals();
  }, []);
}
