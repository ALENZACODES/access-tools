import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SafetyApp, SafetyPanel } from "../src/index.js";

/**
 * Inside a host app the panel shows no second language switch and leaves
 * <html lang> to the host. The standalone SafetyApp keeps both.
 */

const now = () => new Date("2026-11-20T14:00:00.000Z");

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.lang = "host";
});
afterEach(cleanup);

describe("SafetyPanel inside a host app", () => {
  it("has no language switch and does not write <html lang>", () => {
    const onLanguage = vi.fn();
    render(<SafetyPanel language="fr" onLanguage={onLanguage} now={now} store={null} embedded />);
    expect(screen.queryByRole("button", { name: /English|Français/ })).toBeNull();
    expect(document.documentElement.lang).toBe("host");
    expect(onLanguage).not.toHaveBeenCalled();
  });

  it("still marks its own content with the language it shows", () => {
    const { container } = render(<SafetyPanel language="fr" onLanguage={() => undefined} now={now} store={null} embedded />);
    expect(container.firstElementChild?.getAttribute("lang")).toBe("fr");
  });

  it("keeps the switch and <html lang> in the standalone app", () => {
    render(<SafetyApp now={now} store={null} />);
    expect(screen.getByRole("button", { name: /Français/ })).toBeTruthy();
    expect(document.documentElement.lang).toBe("en");
  });

  it("keeps the switch when embedded is not set", () => {
    render(<SafetyPanel language="en" onLanguage={() => undefined} now={now} store={null} />);
    expect(screen.getByRole("button", { name: /Français/ })).toBeTruthy();
  });
});
