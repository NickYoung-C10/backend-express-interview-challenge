import { emptyToNull, formatBudget, parseJsonNames } from "../../src/lib/formatters";

describe("formatBudget", () => {
  it("formats whole dollars as USD", () => {
    expect(formatBudget(50000000)).toBe("$50,000,000");
  });

  it.each([0, null, undefined, -5])("returns null for unknown budget %p", (b) => {
    expect(formatBudget(b)).toBeNull();
  });
});

describe("parseJsonNames", () => {
  it("extracts names from the stored JSON", () => {
    expect(
      parseJsonNames('[{"id": 18, "name": "Drama"}, {"id": 80, "name": "Crime"}]')
    ).toEqual(["Drama", "Crime"]);
  });

  it.each([null, "", "not json", '{"name":"x"}', "[1, {}]"])(
    "returns [] for %p",
    (json) => {
      expect(parseJsonNames(json)).toEqual([]);
    }
  );
});

describe("emptyToNull", () => {
  it("maps empty strings to null", () => {
    expect(emptyToNull("")).toBeNull();
    expect(emptyToNull("2020-01-01")).toBe("2020-01-01");
  });
});
