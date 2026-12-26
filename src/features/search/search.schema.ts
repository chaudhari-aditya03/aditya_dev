import { z } from "zod";

export const SEARCH_MAX_QUERY_LENGTH = 80;

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(SEARCH_MAX_QUERY_LENGTH),
});
