import { describe, it, expect, beforeEach } from "vitest";
import { CookieJar } from "../packages/core/src/shared/cookie";

describe("CookieJar", () => {
  let jar: CookieJar;

  beforeEach(() => {
    jar = new CookieJar();
  });

  describe("setCookies / getCookies basics", () => {
    it("stores and retrieves a simple cookie", () => {
      jar.setCookies("foo=bar", new URL("https://example.com/"));
      const result = jar.getCookies(new URL("https://example.com/"), false);
      expect(result).toBe("foo=bar");
    });

    it("stores multiple cookies from separate setCookies calls", () => {
      jar.setCookies("a=1", new URL("https://example.com/"));
      jar.setCookies("b=2", new URL("https://example.com/"));
      const result = jar.getCookies(new URL("https://example.com/"), false);
      expect(result).toContain("a=1");
      expect(result).toContain("b=2");
    });

    it("overwrites a cookie with the same name/domain/path", () => {
      jar.setCookies("x=old", new URL("https://example.com/"));
      jar.setCookies("x=new", new URL("https://example.com/"));
      const result = jar.getCookies(new URL("https://example.com/"), false);
      expect(result).toBe("x=new");
      expect(result).not.toContain("old");
    });
  });

  describe("path matching", () => {
    it("returns cookies whose path matches the request", () => {
      jar.setCookies("a=1; Path=/foo", new URL("https://example.com/foo"));
      expect(jar.getCookies(new URL("https://example.com/foo"), false)).toBe(
        "a=1",
      );
      expect(
        jar.getCookies(new URL("https://example.com/foo/bar"), false),
      ).toBe("a=1");
    });

    it("does not return cookies for non-matching paths", () => {
      jar.setCookies("a=1; Path=/foo", new URL("https://example.com/foo"));
      expect(jar.getCookies(new URL("https://example.com/bar"), false)).toBe(
        "",
      );
    });

    it("uses default path from URL when not specified", () => {
      jar.setCookies("a=1", new URL("https://example.com/some/path"));
      expect(
        jar.getCookies(new URL("https://example.com/some/other"), false),
      ).toBe("a=1");
      expect(jar.getCookies(new URL("https://example.com/other"), false)).toBe(
        "",
      );
    });
  });

  describe("domain matching", () => {
    it("sends cookies with matching domain to subdomains", () => {
      jar.setCookies(
        "a=1; Domain=example.com",
        new URL("https://example.com/"),
      );
      expect(jar.getCookies(new URL("https://sub.example.com/"), false)).toBe(
        "a=1",
      );
    });

    it("host-only cookies are not sent to subdomains", () => {
      jar.setCookies("a=1", new URL("https://example.com/"));
      expect(jar.getCookies(new URL("https://sub.example.com/"), false)).toBe(
        "",
      );
    });
  });

  describe("httpOnly", () => {
    it("httpOnly cookies are not returned for JS access", () => {
      jar.setCookies(
        "secret=hidden; HttpOnly",
        new URL("https://example.com/"),
      );
      expect(jar.getCookies(new URL("https://example.com/"), true)).toBe("");
    });

    it("httpOnly cookies are returned for non-JS access", () => {
      jar.setCookies(
        "secret=hidden; HttpOnly",
        new URL("https://example.com/"),
      );
      expect(jar.getCookies(new URL("https://example.com/"), false)).toBe(
        "secret=hidden",
      );
    });
  });

  describe("expiration", () => {
    it("removes cookies with maxAge <= 0", () => {
      jar.setCookies("temp=val", new URL("https://example.com/"));
      jar.setCookies("temp=val; Max-Age=0", new URL("https://example.com/"));
      expect(jar.getCookies(new URL("https://example.com/"), false)).toBe("");
    });

    it("does not return expired cookies", () => {
      jar.setCookies(
        "old=val; Expires=Thu, 01 Jan 1970 00:00:00 GMT",
        new URL("https://example.com/"),
      );
      expect(jar.getCookies(new URL("https://example.com/"), false)).toBe("");
    });
  });

  describe("SameSite enforcement", () => {
    it("strict context: all cookies are returned", () => {
      jar.setCookies("a=1; SameSite=Strict", new URL("https://example.com/"));
      jar.setCookies("b=2; SameSite=Lax", new URL("https://example.com/"));
      jar.setCookies(
        "c=3; SameSite=None; Secure",
        new URL("https://example.com/"),
      );
      const result = jar.getCookies(
        new URL("https://example.com/"),
        false,
        "strict",
      );
      expect(result).toContain("a=1");
      expect(result).toContain("b=2");
      expect(result).toContain("c=3");
    });

    it("lax context: strict cookies are blocked", () => {
      jar.setCookies("a=1; SameSite=Strict", new URL("https://example.com/"));
      jar.setCookies("b=2; SameSite=Lax", new URL("https://example.com/"));
      const result = jar.getCookies(
        new URL("https://example.com/"),
        false,
        "lax",
      );
      expect(result).not.toContain("a=1");
      expect(result).toContain("b=2");
    });

    it("cross-site context: only None cookies are returned", () => {
      jar.setCookies("a=1; SameSite=Strict", new URL("https://example.com/"));
      jar.setCookies("b=2; SameSite=Lax", new URL("https://example.com/"));
      jar.setCookies(
        "c=3; SameSite=None; Secure",
        new URL("https://example.com/"),
      );
      const result = jar.getCookies(
        new URL("https://example.com/"),
        false,
        "cross-site",
      );
      expect(result).not.toContain("a=1");
      expect(result).not.toContain("b=2");
      expect(result).toContain("c=3");
    });

    it("defaults SameSite to lax when not specified", () => {
      jar.setCookies("implicit=val", new URL("https://example.com/"));
      const resultCrossSite = jar.getCookies(
        new URL("https://example.com/"),
        false,
        "cross-site",
      );
      expect(resultCrossSite).not.toContain("implicit=val");

      const resultLax = jar.getCookies(
        new URL("https://example.com/"),
        false,
        "lax",
      );
      expect(resultLax).toContain("implicit=val");
    });
  });

  describe("__Secure- / __Host- prefix rules", () => {
    it("rejects __Secure- cookies without Secure flag", () => {
      jar.setCookies("__Secure-id=val", new URL("https://example.com/"));
      expect(jar.getCookies(new URL("https://example.com/"), false)).toBe("");
    });

    it("accepts __Secure- cookies with Secure flag", () => {
      jar.setCookies(
        "__Secure-id=val; Secure",
        new URL("https://example.com/"),
      );
      expect(jar.getCookies(new URL("https://example.com/"), false)).toContain(
        "__Secure-id=val",
      );
    });

    it("rejects __Host- cookies with a Domain attribute", () => {
      jar.setCookies(
        "__Host-id=val; Secure; Domain=example.com",
        new URL("https://example.com/"),
      );
      expect(jar.getCookies(new URL("https://example.com/"), false)).toBe("");
    });

    it("rejects __Host- cookies with a non-/ path", () => {
      jar.setCookies(
        "__Host-id=val; Secure; Path=/foo",
        new URL("https://example.com/"),
      );
      expect(jar.getCookies(new URL("https://example.com/"), false)).toBe("");
    });

    it("accepts __Host- cookies with Secure, no Domain, Path=/", () => {
      jar.setCookies(
        "__Host-id=val; Secure; Path=/",
        new URL("https://example.com/"),
      );
      expect(jar.getCookies(new URL("https://example.com/"), false)).toContain(
        "__Host-id=val",
      );
    });
  });

  describe("dump / load / clear", () => {
    it("dump returns a JSON string of cookies", () => {
      jar.setCookies("a=1", new URL("https://example.com/"));
      const dumped = jar.dump();
      expect(() => JSON.parse(dumped)).not.toThrow();
      const obj = JSON.parse(dumped);
      const keys = Object.keys(obj);
      expect(keys.length).toBe(1);
      expect(obj[keys[0]].name).toBe("a");
    });

    it("load restores cookies from a JSON string", () => {
      jar.setCookies("a=1", new URL("https://example.com/"));
      const dumped = jar.dump();

      const newJar = new CookieJar();
      newJar.load(dumped);
      expect(newJar.getCookies(new URL("https://example.com/"), false)).toBe(
        "a=1",
      );
    });

    it("clear removes all cookies", () => {
      jar.setCookies("a=1", new URL("https://example.com/"));
      jar.clear();
      expect(jar.getCookies(new URL("https://example.com/"), false)).toBe("");
    });
  });

  describe("nameless cookies", () => {
    it("includes nameless cookie values in the output", () => {
      jar.setCookies("=justvalue", new URL("https://example.com/"));
      const result = jar.getCookies(new URL("https://example.com/"), false);
      expect(result).toBe("justvalue");
    });
  });
});
