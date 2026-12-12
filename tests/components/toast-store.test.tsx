import { beforeEach, describe, expect, it, vi } from "vitest";
import { toastStore } from "../../build/playground/components/ui/toast-store";

beforeEach(() => toastStore.clear());

describe("toastStore", () => {
  it("add returns an id and appends an open record with defaults", () => {
    const id = toastStore.add({ title: "Hi" });
    const [t] = toastStore.getSnapshot();
    expect(t).toMatchObject({ id, title: "Hi", variant: "default", open: true, rev: 0 });
  });

  it("reusing an id updates instead of stacking, and bumps rev (restarts the timer)", () => {
    toastStore.add({ id: "x", title: "A" });
    toastStore.add({ id: "x", title: "B", variant: "success" });
    const all = toastStore.getSnapshot();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ title: "B", variant: "success", rev: 1, open: true });
  });

  it("update reopens a closing toast", () => {
    toastStore.add({ id: "x", title: "A" });
    toastStore.dismiss("x");
    expect(toastStore.getSnapshot()[0]!.open).toBe(false);
    toastStore.update("x", { title: "again" });
    expect(toastStore.getSnapshot()[0]).toMatchObject({ open: true, title: "again" });
  });

  it("dismiss closes one or all, calls onDismiss once, and ignores already-closed toasts", () => {
    const onDismiss = vi.fn();
    toastStore.add({ id: "a", onDismiss });
    toastStore.add({ id: "b" });
    toastStore.dismiss("a");
    toastStore.dismiss("a");
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(toastStore.getSnapshot().map((t) => t.open)).toEqual([false, true]);
    toastStore.dismiss();
    expect(toastStore.getSnapshot().every((t) => !t.open)).toBe(true);
  });

  it("remove deletes the record", () => {
    toastStore.add({ id: "a" });
    toastStore.remove("a");
    expect(toastStore.getSnapshot()).toHaveLength(0);
  });

  it("notifies subscribers, stops after unsubscribe, and keeps the snapshot stable when nothing changes", () => {
    const listener = vi.fn();
    const unsubscribe = toastStore.subscribe(listener);
    toastStore.add({ id: "a" });
    expect(listener).toHaveBeenCalledTimes(1);
    const snapshot = toastStore.getSnapshot();
    toastStore.dismiss("nope");
    toastStore.remove("nope");
    expect(toastStore.getSnapshot()).toBe(snapshot); // same reference: required by useSyncExternalStore
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    toastStore.add({ id: "b" });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("caps the number of records", () => {
    for (let i = 0; i < 130; i++) toastStore.add({ id: `t${i}` });
    expect(toastStore.getSnapshot()).toHaveLength(100);
    expect(toastStore.getSnapshot()[99]!.id).toBe("t129");
  });
});
