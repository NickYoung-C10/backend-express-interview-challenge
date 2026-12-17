import { BadRequestError } from "./http-error";

export const PAGE_SIZE = 50;

export interface PageRequest {
  page: number;
  pageSize: number;
  offset: number;
}

export interface Paginated<T> {
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

// `page` query param: absent → 1; otherwise a positive integer.
export const parsePage = (raw: unknown, pageSize = PAGE_SIZE): PageRequest => {
  let page = 1;
  if (raw !== undefined) {
    if (typeof raw !== "string" || !/^\d+$/.test(raw)) {
      throw new BadRequestError("page must be a positive integer");
    }
    page = Number(raw);
    if (page < 1 || !Number.isSafeInteger(page)) {
      throw new BadRequestError("page must be a positive integer");
    }
  }
  return { page, pageSize, offset: (page - 1) * pageSize };
};

export const paginate = <T>(
  data: T[],
  { page, pageSize }: PageRequest,
  total: number
): Paginated<T> => ({
  data,
  pagination: {
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  },
});
