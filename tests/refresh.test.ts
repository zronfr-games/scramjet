import { describe, it, expect } from "vitest";
import { parseDeclarativeRefresh } from "../packages/core/src/shared/refresh";

describe("parseDeclarativeRefresh", () => {
  it("returns null for empty string", () => {
    expect(parseDeclarativeRefresh("")).toBeNull();
  });

  it("parses a simple time-only refresh", () => {
    const result = parseDeclarativeRefresh("5");
    expect(result).toEqual({
      time: 5,
      urlStart: -1,
      urlEnd: -1,
      url: null,
    });
  });

  it("parses time with leading whitespace", () => {
    const result = parseDeclarativeRefresh("  10");
    expect(result).toEqual({
      time: 10,
      urlStart: -1,
      urlEnd: -1,
      url: null,
    });
  });

  it("parses time with fractional seconds (ignoring the fraction)", () => {
    const result = parseDeclarativeRefresh("5.5");
    expect(result).toEqual({
      time: 5,
      urlStart: -1,
      urlEnd: -1,
      url: null,
    });
  });

  it("parses a time starting with a dot (defaults to 0)", () => {
    const result = parseDeclarativeRefresh(".5");
    expect(result).toEqual({
      time: 0,
      urlStart: -1,
      urlEnd: -1,
      url: null,
    });
  });

  it("returns null when no time and no dot", () => {
    expect(parseDeclarativeRefresh("abc")).toBeNull();
  });

  it("parses time;url=<url> with semicolon separator", () => {
    const result = parseDeclarativeRefresh("5;url=https://example.com");
    expect(result).not.toBeNull();
    expect(result!.time).toBe(5);
    expect(result!.url).toBe("https://example.com");
  });

  it("parses time,url=<url> with comma separator", () => {
    const result = parseDeclarativeRefresh("5,url=https://example.com");
    expect(result).not.toBeNull();
    expect(result!.time).toBe(5);
    expect(result!.url).toBe("https://example.com");
  });

  it("parses URL= (case insensitive)", () => {
    const result = parseDeclarativeRefresh("0;URL=https://example.com");
    expect(result).not.toBeNull();
    expect(result!.url).toBe("https://example.com");
  });

  it("parses url= with surrounding whitespace", () => {
    const result = parseDeclarativeRefresh("0 ; url = https://example.com ");
    expect(result).not.toBeNull();
    expect(result!.url).toBe("https://example.com ");
  });

  it("handles quoted URLs (double quotes)", () => {
    const result = parseDeclarativeRefresh('0;url="https://example.com"');
    expect(result).not.toBeNull();
    expect(result!.url).toBe("https://example.com");
  });

  it("handles quoted URLs (single quotes)", () => {
    const result = parseDeclarativeRefresh("0;url='https://example.com'");
    expect(result).not.toBeNull();
    expect(result!.url).toBe("https://example.com");
  });

  it("handles unclosed quotes (reads to end)", () => {
    const result = parseDeclarativeRefresh("0;url='https://example.com");
    expect(result).not.toBeNull();
    expect(result!.url).toBe("https://example.com");
  });

  it("returns null for non-whitespace, non-separator after time", () => {
    expect(parseDeclarativeRefresh("5abc")).toBeNull();
  });

  it("handles whitespace separator", () => {
    const result = parseDeclarativeRefresh("3 https://example.com/page");
    expect(result).not.toBeNull();
    expect(result!.time).toBe(3);
    expect(result!.url).toBe("https://example.com/page");
  });

  it("handles 0-time redirect", () => {
    const result = parseDeclarativeRefresh("0;url=https://new-site.com");
    expect(result!.time).toBe(0);
    expect(result!.url).toBe("https://new-site.com");
  });

  it("records correct urlStart and urlEnd positions", () => {
    const input = "5;url=https://example.com";
    const result = parseDeclarativeRefresh(input);
    expect(result).not.toBeNull();
    expect(input.slice(result!.urlStart, result!.urlEnd)).toBe(
      "https://example.com",
    );
  });

  it("records correct positions for quoted URLs", () => {
    const input = '5;url="https://example.com"';
    const result = parseDeclarativeRefresh(input);
    expect(result).not.toBeNull();
    expect(input.slice(result!.urlStart, result!.urlEnd)).toBe(
      "https://example.com",
    );
  });

  it("handles complex real-world meta refresh content", () => {
    const result = parseDeclarativeRefresh(
      "1; URL='https://www.example.org/new-page'",
    );
    expect(result).not.toBeNull();
    expect(result!.time).toBe(1);
    expect(result!.url).toBe("https://www.example.org/new-page");
  });
});
