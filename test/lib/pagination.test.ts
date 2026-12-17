import { PAGE_SIZE, paginate, parsePage } from "../../src/lib/pagination";
import { BadRequestError } from "../../src/lib/http-error";

describe("parsePage", () => {
  it("defaults to page 1", () => {
    expect(parsePage(undefined)).toEqual({ page: 1, pageSize: PAGE_SIZE, offset: 0 });
  });

  it("computes the offset from the page", () => {
    expect(parsePage("3")).toEqual({ page: 3, pageSize: 50, offset: 100 });
  });

  it.each(["0", "-1", "1.5", "abc", "", "1e3", String(2 ** 60)])(
    "rejects %p",
    (raw) => {
      expect(() => parsePage(raw)).toThrow(BadRequestError);
    }
  );

  it("rejects repeated page params", () => {
    expect(() => parsePage(["1", "2"])).toThrow(BadRequestError);
  });
});

describe("paginate", () => {
  it("wraps data with pagination metadata", () => {
    expect(paginate(["a"], parsePage("2"), 101)).toEqual({
      data: ["a"],
      pagination: { page: 2, pageSize: 50, total: 101, totalPages: 3 },
    });
  });

  it("reports zero pages for zero results", () => {
    expect(paginate([], parsePage(undefined), 0).pagination.totalPages).toBe(0);
  });
});
