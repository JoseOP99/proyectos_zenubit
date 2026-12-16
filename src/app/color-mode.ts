import {useSyncExternalStore} from "react";

const systemPreference = "(prefers-color-scheme: dark)";
const modeEvent = "zen-color-mode";
const serverMode = () => false;
const overrides = new Map<string, boolean>();

function subscribe(update: () => void) {
  const media = window.matchMedia(systemPreference);
  media.addEventListener("change", update);
  window.addEventListener("storage", update);
  window.addEventListener(modeEvent, update);
  return () => {
    media.removeEventListener("change", update);
    window.removeEventListener("storage", update);
    window.removeEventListener(modeEvent, update);
  };
}

export function useColorMode(business = "home") {
  const key = "zen-mode-" + business;
  const dark = useSyncExternalStore(subscribe, () => {
    if (overrides.has(key)) return overrides.get(key)!;
    try {
      const saved = localStorage.getItem(key) ?? localStorage.getItem("theme");
      if (saved === "dark" || saved === "light") return saved === "dark";
    } catch { /* Use the device preference when storage is unavailable. */ }
    return window.matchMedia(systemPreference).matches;
  }, serverMode);

  function toggle() {
    try {
      localStorage.setItem(key, dark ? "light" : "dark");
      overrides.delete(key);
    } catch {
      overrides.set(key, !dark);
    }
    window.dispatchEvent(new Event(modeEvent));
  }
  return [dark, toggle] as const;
}
