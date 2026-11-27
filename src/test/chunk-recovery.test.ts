import { describe, expect, it, vi } from "vitest";
import { CHUNK_RECOVERY_SCRIPT } from "@/lib/chunk-recovery";

function setup(storage: Storage = window.sessionStorage) {
  const target = new EventTarget();
  const reload = vi.fn();
  new Function("window", "sessionStorage", "location", CHUNK_RECOVERY_SCRIPT)(target, storage, { reload });
  return { target, reload };
}

function preloadError() {
  return Object.assign(new Event("vite:preloadError", { cancelable: true }), {
    payload: new Error("Failed to fetch dynamically imported module"),
  });
}

describe("failed route import recovery", () => {
  it("keeps the failed import rejected instead of letting Vite return undefined", () => {
    sessionStorage.clear();
    const { target, reload } = setup();
    const event = preloadError();
    target.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does not repeatedly reload when a download keeps failing", () => {
    sessionStorage.clear();
    const { target, reload } = setup();
    target.dispatchEvent(preloadError());
    target.dispatchEvent(preloadError());
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("preserves loading errors when browser storage is unavailable", () => {
    const storage = { getItem: () => { throw new Error("Storage blocked"); } } as unknown as Storage;
    const { target, reload } = setup(storage);
    const event = preloadError();
    expect(() => target.dispatchEvent(event)).not.toThrow();
    expect(event.defaultPrevented).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not reload for unrelated application errors", () => {
    sessionStorage.clear();
    const { target, reload } = setup();
    target.dispatchEvent(Object.assign(new Event("error"), { message: "An unrelated error" }));
    expect(reload).not.toHaveBeenCalled();
  });
});