import { describe, it, expect } from "vitest";
import {
  parseMimeType,
  isImageMimeType,
  isAudioOrVideoMimeType,
  isFontMimeType,
  isZipBasedMimeType,
  isArchiveMimeType,
  isXmlMimeType,
  isHtmlMimeType,
  isScriptableMimeType,
  isJavascriptMimeType,
  isJavascriptMimeTypeEssenceMatch,
  isScriptType,
  isModuleScriptType,
  isInlineDisplayableMimeType,
} from "../packages/core/src/shared/mime";

describe("parseMimeType", () => {
  it("parses a simple MIME type", () => {
    const result = parseMimeType("text/html");
    expect(result).toEqual({
      type: "text",
      subtype: "html",
      essence: "text/html",
    });
  });

  it("lowercases the essence", () => {
    const result = parseMimeType("Text/HTML");
    expect(result).toEqual({
      type: "Text",
      subtype: "HTML",
      essence: "text/html",
    });
  });

  it("strips parameters after semicolon", () => {
    const result = parseMimeType("text/html; charset=utf-8");
    expect(result).toEqual({
      type: "text",
      subtype: "html",
      essence: "text/html",
    });
  });

  it("trims HTTP whitespace", () => {
    const result = parseMimeType("  text/plain  ");
    expect(result).toEqual({
      type: "text",
      subtype: "plain",
      essence: "text/plain",
    });
  });

  it("returns null for empty string", () => {
    expect(parseMimeType("")).toBeNull();
  });

  it("returns null for whitespace-only string", () => {
    expect(parseMimeType("   ")).toBeNull();
  });

  it("returns null for string with no slash", () => {
    expect(parseMimeType("texthtml")).toBeNull();
  });

  it("returns null for string starting with slash", () => {
    expect(parseMimeType("/html")).toBeNull();
  });

  it("returns null for string ending with slash", () => {
    expect(parseMimeType("text/")).toBeNull();
  });

  it("handles application/json", () => {
    const result = parseMimeType("application/json");
    expect(result!.essence).toBe("application/json");
  });

  it("handles MIME types with +suffix", () => {
    const result = parseMimeType("application/atom+xml");
    expect(result!.subtype).toBe("atom+xml");
    expect(result!.essence).toBe("application/atom+xml");
  });
});

describe("isImageMimeType", () => {
  it("returns true for image types", () => {
    expect(isImageMimeType("image/png")).toBe(true);
    expect(isImageMimeType("image/jpeg")).toBe(true);
    expect(isImageMimeType("image/svg+xml")).toBe(true);
    expect(isImageMimeType("Image/PNG")).toBe(true);
  });

  it("returns false for non-image types", () => {
    expect(isImageMimeType("text/html")).toBe(false);
    expect(isImageMimeType("application/json")).toBe(false);
  });

  it("returns false for invalid input", () => {
    expect(isImageMimeType("invalid")).toBe(false);
  });
});

describe("isAudioOrVideoMimeType", () => {
  it("returns true for audio types", () => {
    expect(isAudioOrVideoMimeType("audio/mpeg")).toBe(true);
    expect(isAudioOrVideoMimeType("Audio/OGG")).toBe(true);
  });

  it("returns true for video types", () => {
    expect(isAudioOrVideoMimeType("video/mp4")).toBe(true);
  });

  it("returns true for application/ogg", () => {
    expect(isAudioOrVideoMimeType("application/ogg")).toBe(true);
  });

  it("returns false for text types", () => {
    expect(isAudioOrVideoMimeType("text/plain")).toBe(false);
  });

  it("returns false for invalid input", () => {
    expect(isAudioOrVideoMimeType("notamime")).toBe(false);
  });
});

describe("isFontMimeType", () => {
  it("returns true for font/ types", () => {
    expect(isFontMimeType("font/woff2")).toBe(true);
    expect(isFontMimeType("Font/WOFF")).toBe(true);
  });

  it("returns true for registered font essences", () => {
    expect(isFontMimeType("application/font-woff")).toBe(true);
    expect(isFontMimeType("application/vnd.ms-fontobject")).toBe(true);
    expect(isFontMimeType("application/font-otf")).toBe(true);
  });

  it("returns false for non-font types", () => {
    expect(isFontMimeType("text/css")).toBe(false);
  });
});

describe("isZipBasedMimeType", () => {
  it("returns true for application/zip", () => {
    expect(isZipBasedMimeType("application/zip")).toBe(true);
  });

  it("returns true for subtypes ending in +zip", () => {
    expect(isZipBasedMimeType("application/vnd.openxmlformats+zip")).toBe(true);
  });

  it("returns false for non-zip types", () => {
    expect(isZipBasedMimeType("application/gzip")).toBe(false);
  });
});

describe("isArchiveMimeType", () => {
  it("returns true for archive types", () => {
    expect(isArchiveMimeType("application/zip")).toBe(true);
    expect(isArchiveMimeType("application/x-rar-compressed")).toBe(true);
    expect(isArchiveMimeType("application/x-gzip")).toBe(true);
  });

  it("returns false for non-archive types", () => {
    expect(isArchiveMimeType("application/json")).toBe(false);
  });
});

describe("isXmlMimeType", () => {
  it("returns true for text/xml", () => {
    expect(isXmlMimeType("text/xml")).toBe(true);
  });

  it("returns true for application/xml", () => {
    expect(isXmlMimeType("application/xml")).toBe(true);
  });

  it("returns true for subtypes ending in +xml", () => {
    expect(isXmlMimeType("application/atom+xml")).toBe(true);
    expect(isXmlMimeType("application/svg+xml")).toBe(true);
  });

  it("returns false for non-xml types", () => {
    expect(isXmlMimeType("text/html")).toBe(false);
  });
});

describe("isHtmlMimeType", () => {
  it("returns true for text/html", () => {
    expect(isHtmlMimeType("text/html")).toBe(true);
    expect(isHtmlMimeType("Text/HTML")).toBe(true);
  });

  it("returns false for text/plain", () => {
    expect(isHtmlMimeType("text/plain")).toBe(false);
  });
});

describe("isScriptableMimeType", () => {
  it("returns true for HTML", () => {
    expect(isScriptableMimeType("text/html")).toBe(true);
  });

  it("returns true for XML", () => {
    expect(isScriptableMimeType("application/xml")).toBe(true);
    expect(isScriptableMimeType("application/xhtml+xml")).toBe(true);
  });

  it("returns true for PDF", () => {
    expect(isScriptableMimeType("application/pdf")).toBe(true);
  });

  it("returns false for images", () => {
    expect(isScriptableMimeType("image/png")).toBe(false);
  });
});

describe("isJavascriptMimeType", () => {
  it("returns true for standard JS MIME types", () => {
    expect(isJavascriptMimeType("text/javascript")).toBe(true);
    expect(isJavascriptMimeType("application/javascript")).toBe(true);
    expect(isJavascriptMimeType("application/ecmascript")).toBe(true);
  });

  it("returns true for legacy JS MIME types", () => {
    expect(isJavascriptMimeType("text/jscript")).toBe(true);
    expect(isJavascriptMimeType("text/livescript")).toBe(true);
  });

  it("returns false for non-JS types", () => {
    expect(isJavascriptMimeType("text/html")).toBe(false);
    expect(isJavascriptMimeType("application/json")).toBe(false);
  });
});

describe("isJavascriptMimeTypeEssenceMatch", () => {
  it("returns true for JS essence strings (case insensitive)", () => {
    expect(isJavascriptMimeTypeEssenceMatch("text/javascript")).toBe(true);
    expect(isJavascriptMimeTypeEssenceMatch("TEXT/JAVASCRIPT")).toBe(true);
  });

  it("returns false for empty/whitespace", () => {
    expect(isJavascriptMimeTypeEssenceMatch("")).toBe(false);
    expect(isJavascriptMimeTypeEssenceMatch("  ")).toBe(false);
  });

  it("returns false for non-JS strings", () => {
    expect(isJavascriptMimeTypeEssenceMatch("text/html")).toBe(false);
  });
});

describe("isScriptType", () => {
  it("returns true for null/undefined (classic script)", () => {
    expect(isScriptType(null)).toBe(true);
    expect(isScriptType(undefined)).toBe(true);
  });

  it("returns true for empty string", () => {
    expect(isScriptType("")).toBe(true);
  });

  it('returns true for "module"', () => {
    expect(isScriptType("module")).toBe(true);
    expect(isScriptType("Module")).toBe(true);
    expect(isScriptType("MODULE")).toBe(true);
  });

  it("returns true for JS MIME type essences", () => {
    expect(isScriptType("text/javascript")).toBe(true);
  });

  it("returns false for non-script types like importmap", () => {
    expect(isScriptType("importmap")).toBe(false);
    expect(isScriptType("application/json")).toBe(false);
  });
});

describe("isModuleScriptType", () => {
  it('returns true for "module" (case insensitive)', () => {
    expect(isModuleScriptType("module")).toBe(true);
    expect(isModuleScriptType("Module")).toBe(true);
    expect(isModuleScriptType("  module  ")).toBe(true);
  });

  it("returns false for null/undefined", () => {
    expect(isModuleScriptType(null)).toBe(false);
    expect(isModuleScriptType(undefined)).toBe(false);
  });

  it("returns false for empty string", () => {
    expect(isModuleScriptType("")).toBe(false);
  });

  it("returns false for text/javascript", () => {
    expect(isModuleScriptType("text/javascript")).toBe(false);
  });
});

describe("isInlineDisplayableMimeType", () => {
  it("returns true for text/* types", () => {
    expect(isInlineDisplayableMimeType("text/plain")).toBe(true);
    expect(isInlineDisplayableMimeType("text/css")).toBe(true);
  });

  it("returns true for images, audio, video, fonts", () => {
    expect(isInlineDisplayableMimeType("image/png")).toBe(true);
    expect(isInlineDisplayableMimeType("audio/mp3")).toBe(true);
    expect(isInlineDisplayableMimeType("video/mp4")).toBe(true);
    expect(isInlineDisplayableMimeType("font/woff2")).toBe(true);
  });

  it("returns true for HTML, JS, XML, PDF, JSON", () => {
    expect(isInlineDisplayableMimeType("text/html")).toBe(true);
    expect(isInlineDisplayableMimeType("text/javascript")).toBe(true);
    expect(isInlineDisplayableMimeType("application/xml")).toBe(true);
    expect(isInlineDisplayableMimeType("application/pdf")).toBe(true);
    expect(isInlineDisplayableMimeType("application/json")).toBe(true);
  });

  it("returns false for binary/download types", () => {
    expect(isInlineDisplayableMimeType("application/octet-stream")).toBe(false);
    expect(isInlineDisplayableMimeType("application/zip")).toBe(false);
  });

  it("returns false for invalid input", () => {
    expect(isInlineDisplayableMimeType("not-a-mime")).toBe(false);
  });
});
