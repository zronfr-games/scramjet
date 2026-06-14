import { describe, it, expect } from "vitest";
import {
  parse,
  parseString,
  parseNameValuePair,
  splitCookiesString,
} from "../packages/core/src/shared/set-cookie-parser";

describe("parseNameValuePair", () => {
  it("parses a simple name=value pair", () => {
    const result = parseNameValuePair("foo=bar");
    expect(result).toEqual({ name: "foo", value: "bar" });
  });

  it("trims whitespace from name and value", () => {
    const result = parseNameValuePair("  foo  =  bar  ");
    expect(result).toEqual({ name: "foo", value: "bar" });
  });

  it("handles value with embedded equals signs", () => {
    const result = parseNameValuePair("token=abc=def=ghi");
    expect(result).toEqual({ name: "token", value: "abc=def=ghi" });
  });

  it("treats a bare value (no =) as a nameless cookie", () => {
    const result = parseNameValuePair("justvalue");
    expect(result).toEqual({ name: "", value: "justvalue" });
  });

  it("returns null for empty input", () => {
    expect(parseNameValuePair("")).toBeNull();
    expect(parseNameValuePair("   ")).toBeNull();
  });

  it("rejects nameless cookies starting with __Secure-", () => {
    expect(parseNameValuePair("__Secure-ID")).toBeNull();
  });

  it("rejects nameless cookies starting with __Host-", () => {
    expect(parseNameValuePair("__Host-ID")).toBeNull();
  });

  it("rejects cookies with control characters in name", () => {
    expect(parseNameValuePair("fo\x01o=bar")).toBeNull();
  });

  it("rejects cookies with control characters in value", () => {
    expect(parseNameValuePair("foo=ba\x7Fr")).toBeNull();
  });

  it("allows tab characters (0x09) in values", () => {
    const result = parseNameValuePair("foo=bar\tbaz");
    expect(result).toEqual({ name: "foo", value: "bar\tbaz" });
  });

  it("rejects cookies exceeding MAX_COOKIE_PAIR_BYTES (4096)", () => {
    const longValue = "x".repeat(4097);
    expect(parseNameValuePair(`k=${longValue}`)).toBeNull();
  });
});

describe("parseString", () => {
  it("parses a simple Set-Cookie string", () => {
    const result = parseString("session=abc123");
    expect(result).toEqual({ name: "session", value: "abc123" });
  });

  it("parses expires attribute", () => {
    const result = parseString("id=a; Expires=Thu, 01 Jan 2099 00:00:00 GMT");
    expect(result).not.toBeNull();
    expect(result!.name).toBe("id");
    expect(result!.expires).toBeInstanceOf(Date);
  });

  it("parses max-age attribute", () => {
    const result = parseString("id=a; Max-Age=3600");
    expect(result).not.toBeNull();
    expect(result!.maxAge).toBe(3600);
  });

  it("parses secure flag", () => {
    const result = parseString("id=a; Secure");
    expect(result!.secure).toBe(true);
  });

  it("parses httpOnly flag", () => {
    const result = parseString("id=a; HttpOnly");
    expect(result!.httpOnly).toBe(true);
  });

  it("parses sameSite attribute", () => {
    const result = parseString("id=a; SameSite=Strict");
    expect(result!.sameSite).toBe("Strict");
  });

  it("parses partitioned flag", () => {
    const result = parseString("id=a; Partitioned");
    expect(result!.partitioned).toBe(true);
  });

  it("parses domain and path attributes", () => {
    const result = parseString("id=a; Domain=example.com; Path=/foo");
    expect(result!.domain).toBe("example.com");
    expect(result!.path).toBe("/foo");
  });

  it("returns null for empty input", () => {
    expect(parseString("")).toBeNull();
    expect(parseString("   ")).toBeNull();
  });

  it("handles a full cookie string with all attributes", () => {
    const result = parseString(
      "id=abc; Domain=.example.com; Path=/; Expires=Thu, 01 Jan 2099 00:00:00 GMT; Max-Age=86400; Secure; HttpOnly; SameSite=None; Partitioned",
    );
    expect(result).not.toBeNull();
    expect(result!.name).toBe("id");
    expect(result!.value).toBe("abc");
    expect(result!.domain).toBe(".example.com");
    expect(result!.path).toBe("/");
    expect(result!.secure).toBe(true);
    expect(result!.httpOnly).toBe(true);
    expect(result!.sameSite).toBe("None");
    expect(result!.partitioned).toBe(true);
  });
});

describe("parse", () => {
  it("parses a single Set-Cookie header value", () => {
    const result = parse("id=abc; Path=/");
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("id");
  });

  it("returns empty array for undefined input", () => {
    expect(parse(undefined)).toEqual([]);
  });

  it("returns empty array for empty string", () => {
    expect(parse("")).toEqual([]);
  });

  it("returns empty array for whitespace-only string", () => {
    expect(parse("   ")).toEqual([]);
  });
});

describe("splitCookiesString", () => {
  it("returns the array as-is when given an array", () => {
    const input = ["a=1", "b=2"];
    expect(splitCookiesString(input)).toBe(input);
  });

  it("returns empty array for non-string/non-array input", () => {
    expect(splitCookiesString(42)).toEqual([]);
    expect(splitCookiesString(null)).toEqual([]);
    expect(splitCookiesString(undefined)).toEqual([]);
  });

  it("splits multiple Set-Cookie values separated by commas", () => {
    const input = "a=1; Path=/, b=2; HttpOnly";
    const result = splitCookiesString(input);
    expect(result).toHaveLength(2);
    expect(result[0]).toContain("a=1");
    expect(result[1]).toContain("b=2");
  });

  it("does not split on commas that are part of Expires dates", () => {
    const input = "a=1; Expires=Thu, 01 Jan 2099 00:00:00 GMT";
    const result = splitCookiesString(input);
    expect(result).toHaveLength(1);
    expect(result[0]).toContain("Expires=Thu, 01 Jan 2099 00:00:00 GMT");
  });

  it("handles a single cookie string without commas", () => {
    const result = splitCookiesString("session=xyz; Secure");
    expect(result).toEqual(["session=xyz; Secure"]);
  });
});
