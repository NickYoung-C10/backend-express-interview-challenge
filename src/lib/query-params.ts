import { BadRequestError } from "./http-error";

export type SortOrder = "asc" | "desc";

// Repeated params (?x=1&x=2) arrive as arrays; treat them as invalid.
const single = (name: string, raw: unknown): string | undefined => {
  if (raw === undefined) return undefined;
  if (typeof raw !== "string") {
    throw new BadRequestError(`${name} must be given once`);
  }
  return raw.trim();
};

// Path ids: positive integers only ("2abc" is a 400, not movie 2).
export const parseId = (raw: string): number => {
  const id = Number(raw);
  if (!/^\d+$/.test(raw) || id < 1 || !Number.isSafeInteger(id)) {
    throw new BadRequestError("id must be a positive integer");
  }
  return id;
};

export const parseYear =(raw: unknown): number | undefined => {
  const value = single("year", raw);
  if (value === undefined) return undefined;
  if (!/^\d{4}$/.test(value)) {
    throw new BadRequestError("year must be a 4-digit year");
  }
  return Number(value);
};

export const parseGenre = (raw: unknown): string | undefined => {
  const value = single("genre", raw);
  if (value === undefined) return undefined;
  if (value.length === 0 || value.length > 50) {
    throw new BadRequestError("genre must be 1-50 characters");
  }
  return value;
};

export const parseOrder = (raw: unknown): SortOrder => {
  const value = single("order", raw)?.toLowerCase();
  if (value === undefined) return "asc";
  if (value !== "asc" && value !== "desc") {
    throw new BadRequestError("order must be 'asc' or 'desc'");
  }
  return value;
};
