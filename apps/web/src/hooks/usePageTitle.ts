import { useEffect } from "react";

const SITE = "Space Explorer";
const HOME = `${SITE} · Qué ver en el cielo esta noche`;

/** Sets the tab title for the current page; with no title, the home page's. */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : HOME;
  }, [title]);
}
