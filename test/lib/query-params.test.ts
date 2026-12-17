import { parseGenre, parseId, parseOrder, parseYear } from "../../src/lib/query-params";
import { BadRequestError } from "../../src/lib/http-error";

describe("parseYear", () => {
  it("accepts a 4-digit year or nothing", () => {
    expect(parseYear("1999")).toBe(1999);
    expect(parseYear(undefined)).toBeUndefined();
  });

  it.each(["99", "19999", "abc", "", ["1999", "2000"]])("rejects %p", (raw) => {
    expect(() => parseYear(raw)).toThrow(BadRequestError);
  });
});

describe("parseGenre", () => {
  it("trims the value", () => {
    expect(parseGenre("  Drama ")).toBe("Drama");
    expect(parseGenre(undefined)).toBeUndefined();
  });

  it.each(["", "   ", "x".repeat(51), ["a", "b"]])("rejects %p", (raw) => {
    expect(() => parseGenre(raw)).toThrow(BadRequestError);
  });
});

describe("parseOrder", () => {
  it("defaults to asc and is case-insensitive", () => {
    expect(parseOrder(undefined)).toBe("asc");
    expect(parseOrder("DESC")).toBe("desc");
  });

  it("rejects other values", () => {
    expect(() => parseOrder("newest")).toThrow(BadRequestError);
  });
});

describe("parseId", () => {
  it("accepts positive integers", () => {
    expect(parseId("296")).toBe(296);
  });

  it.each(["0", "-1", "2abc", "1.5", "", String(2 ** 60)])("rejects %p", (raw) => {
    expect(() => parseId(raw)).toThrow(BadRequestError);
  });
});
