import "server-only";
import { CACHE_TAGS, cachedPublic } from "@/lib/cache";
import type { CategoryKind } from "@/models/category";
import { listCategories, type CategoryDTO } from "./taxonomy.service";

/** Cached visible categories for public filter lists and labels. */
export async function getVisibleCategories(kind: CategoryKind): Promise<CategoryDTO[]> {
  return cachedPublic(["taxonomy", "categories", kind], [CACHE_TAGS.taxonomy], () =>
    listCategories(kind),
  );
}
