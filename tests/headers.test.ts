import { describe, it, expect } from "vitest";
import { ScramjetHeaders } from "../packages/core/src/shared/headers";

describe("ScramjetHeaders", () => {
  describe("set / get", () => {
    it("sets and gets a header (case insensitive)", () => {
      const h = new ScramjetHeaders();
      h.set("Content-Type", "text/html");
      expect(h.get("content-type")).toBe("text/html");
      expect(h.get("Content-Type")).toBe("text/html");
      expect(h.get("CONTENT-TYPE")).toBe("text/html");
    });

    it("returns null for missing headers", () => {
      const h = new ScramjetHeaders();
      expect(h.get("x-missing")).toBeNull();
    });

    it("overwrites on duplicate set", () => {
      const h = new ScramjetHeaders();
      h.set("X-Custom", "old");
      h.set("x-custom", "new");
      expect(h.get("x-custom")).toBe("new");
    });
  });

  describe("has / delete", () => {
    it("has returns true for existing headers", () => {
      const h = new ScramjetHeaders();
      h.set("Authorization", "Bearer token");
      expect(h.has("authorization")).toBe(true);
      expect(h.has("Authorization")).toBe(true);
    });

    it("has returns false for missing headers", () => {
      const h = new ScramjetHeaders();
      expect(h.has("missing")).toBe(false);
    });

    it("delete removes a header", () => {
      const h = new ScramjetHeaders();
      h.set("X-Remove", "val");
      h.delete("x-remove");
      expect(h.has("x-remove")).toBe(false);
      expect(h.get("x-remove")).toBeNull();
    });
  });

  describe("toRawHeaders", () => {
    it("converts to an array of [key, value] pairs", () => {
      const h = new ScramjetHeaders();
      h.set("Content-Type", "text/html");
      h.set("X-Custom", "value");
      const raw = h.toRawHeaders();
      expect(raw).toEqual(
        expect.arrayContaining([
          ["content-type", "text/html"],
          ["x-custom", "value"],
        ]),
      );
    });

    it("returns empty array for no headers", () => {
      const h = new ScramjetHeaders();
      expect(h.toRawHeaders()).toEqual([]);
    });
  });

  describe("toNativeHeaders", () => {
    it("returns a native Headers object", () => {
      const h = new ScramjetHeaders();
      h.set("Accept", "application/json");
      const native = h.toNativeHeaders();
      expect(native).toBeInstanceOf(Headers);
      expect(native.get("accept")).toBe("application/json");
    });
  });

  describe("fromRawHeaders", () => {
    it("constructs ScramjetHeaders from raw [key, value] pairs", () => {
      const h = ScramjetHeaders.fromRawHeaders([
        ["Content-Type", "text/html"],
        ["X-Custom", "foo"],
      ]);
      expect(h.get("content-type")).toBe("text/html");
      expect(h.get("x-custom")).toBe("foo");
    });

    it("handles duplicate keys by overwriting", () => {
      const h = ScramjetHeaders.fromRawHeaders([
        ["X-Dup", "first"],
        ["X-Dup", "second"],
      ]);
      expect(h.get("x-dup")).toBe("second");
    });
  });

  describe("fromNativeHeaders", () => {
    it("constructs from a native Headers object", () => {
      const native = new Headers();
      native.set("Content-Type", "application/json");
      const h = ScramjetHeaders.fromNativeHeaders(native);
      expect(h.get("content-type")).toBe("application/json");
    });
  });

  describe("clone", () => {
    it("creates an independent copy", () => {
      const h = new ScramjetHeaders();
      h.set("X-Original", "val");
      const cloned = h.clone();
      expect(cloned.get("x-original")).toBe("val");

      cloned.set("x-original", "modified");
      expect(h.get("x-original")).toBe("val");
      expect(cloned.get("x-original")).toBe("modified");
    });
  });
});
