import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// jsdom has no real modal <dialog>. Mirror the parts of the spec our components rely on.
const proto = HTMLDialogElement.prototype;
proto.showModal = function showModal(this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.show = proto.showModal;
proto.close = function close(this: HTMLDialogElement) {
  if (!this.hasAttribute("open")) return;
  this.removeAttribute("open");
  this.dispatchEvent(new Event("close"));
};

afterEach(cleanup);

// jsdom has no PointerEvent: without it `pointerType` is silently dropped from fireEvent.pointer*(…, { pointerType }).
if (typeof window.PointerEvent === "undefined") {
  class PointerEventShim extends MouseEvent {
    pointerType: string;
    constructor(type: string, init: MouseEventInit & { pointerType?: string } = {}) {
      super(type, init);
      this.pointerType = init.pointerType ?? "";
    }
  }
  (window as unknown as { PointerEvent: unknown }).PointerEvent = PointerEventShim;
}
