import { useEffect, useState } from "react";
import { config } from "../config/config";

type VisitorCount =
  | { status: "loading" }
  | { status: "ready"; count: number }
  | { status: "error" };

// Every call to the API counts as a visit, so it's made once per page load and shared.
// The counter shows in the sidebar on desktop and in the footer on phones, and React's
// StrictMode runs effects twice in development. Both would double-count without this.
let countRequest: Promise<number> | null = null;

function requestVisitorCount(apiUrl: string): Promise<number> {
  countRequest ??= fetch(apiUrl)
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`Failed to fetch visitor count: ${response.status}`);
      }
      return Number(await response.json());
    })
    .catch((error: unknown) => {
      console.error("Error fetching visitor count:", error);
      throw error;
    });
  return countRequest;
}

export function useVisitorCount(): VisitorCount {
  const apiUrl = config.apiUrl;
  // Without an API URL there is nothing to count, so the counter reports itself
  // as unavailable and no request is made.
  const [state, setState] = useState<VisitorCount>(() =>
    apiUrl ? { status: "loading" } : { status: "error" }
  );

  useEffect(() => {
    if (!apiUrl) return;

    let active = true;
    requestVisitorCount(apiUrl).then(
      (count) => active && setState({ status: "ready", count }),
      () => active && setState({ status: "error" })
    );
    return () => {
      active = false;
    };
  }, [apiUrl]);

  return state;
}
