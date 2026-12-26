import { describe, expect, it } from "vitest";
import { projectFilterSchema } from "@/features/projects/project.schema";
import {
  buildProjectHref,
  countActiveProjectFilters,
  getPaginationItems,
  hasActiveProjectFilters,
  normalizeExplorerFilters,
  normalizeProjectView,
  withFilterChange,
  type ProjectExplorerState,
} from "@/features/projects/project-url";

const baseState: ProjectExplorerState = {
  q: "",
  category: "all",
  tech: "all",
  stage: "all",
  sort: "featured",
  page: 1,
  view: "grid",
};

describe("project explorer URL state", () => {
  it("parses defaults, valid values, arrays, and unknown values safely", () => {
    expect(projectFilterSchema.parse({})).toEqual({
      q: "",
      category: "all",
      tech: "all",
      stage: "all",
      sort: "featured",
      view: "grid",
      page: 1,
    });

    expect(
      projectFilterSchema.parse({
        q: ["  hello   world  ", "ignored"],
        category: "  FULL-STACK ",
        tech: ["MongoDB"],
        stage: "Concept",
        sort: "title",
        view: "LIST",
        page: "3",
      }),
    ).toEqual({
      q: "hello world",
      category: "full-stack",
      tech: "MongoDB",
      stage: "concept",
      sort: "az",
      view: "list",
      page: 3,
    });

    // Unknown/unsafe values fall back to defaults rather than erroring.
    expect(
      projectFilterSchema.parse({
        q: "a",
        category: "Not A Slug!",
        stage: "shipped",
        sort: "oldest",
        view: "masonry",
        page: "-4",
      }),
    ).toEqual({
      q: "",
      category: "all",
      tech: "all",
      stage: "all",
      sort: "featured",
      view: "grid",
      page: 1,
    });

    expect(projectFilterSchema.parse({ q: "x".repeat(200) }).q).toHaveLength(100);
    expect(projectFilterSchema.parse({ page: "999999" }).page).toBe(1);
    expect(normalizeProjectView("list")).toBe("list");
    expect(normalizeProjectView("gallery")).toBe("grid");
  });

  it("builds clean shareable hrefs and resets to page 1 on filter changes", () => {
    expect(buildProjectHref(baseState)).toBe("/projects");

    const filtered: ProjectExplorerState = {
      ...baseState,
      q: "ecare crm",
      category: "full-stack",
      tech: "MongoDB",
      stage: "in-progress",
      sort: "updated",
      page: 2,
      view: "list",
    };

    expect(buildProjectHref(filtered)).toBe(
      "/projects?q=ecare+crm&category=full-stack&tech=MongoDB&stage=in-progress&sort=updated&page=2",
    );
    expect(buildProjectHref(filtered, {}, { includeView: true })).toContain("view=list");
    expect(buildProjectHref(baseState, { view: "list" }, { includeView: true })).toBe(
      "/projects?view=list",
    );
    expect(buildProjectHref(filtered, { category: "all", page: 1 })).not.toContain("category=all");
    expect(buildProjectHref(filtered, { category: "all", page: 1 })).not.toContain("page=");
    expect(withFilterChange(filtered, { tech: "React" })).toMatchObject({
      tech: "React",
      page: 1,
    });
  });

  it("normalizes unknown categories/tech and matches tech case-insensitively", () => {
    const filters = projectFilterSchema.parse({
      category: "unknown-category",
      tech: "mongodb",
    });
    expect(
      normalizeExplorerFilters(filters, {
        categories: ["full-stack", "frontend"],
        tech: ["MongoDB", "Next.js"],
      }),
    ).toMatchObject({ category: "all", tech: "MongoDB" });

    const known = projectFilterSchema.parse({ category: "frontend", tech: "react" });
    expect(
      normalizeExplorerFilters(known, {
        categories: ["full-stack", "frontend"],
        tech: ["React", "MongoDB"],
      }),
    ).toMatchObject({ category: "frontend", tech: "React" });

    const absent = projectFilterSchema.parse({ category: "all", tech: "Cobol" });
    expect(
      normalizeExplorerFilters(absent, { categories: ["full-stack"], tech: ["React"] }),
    ).toMatchObject({ category: "all", tech: "all" });
  });

  it("counts active filters and builds compact pagination ranges", () => {
    expect(hasActiveProjectFilters(baseState)).toBe(false);
    expect(countActiveProjectFilters(baseState)).toBe(0);
    expect(hasActiveProjectFilters({ q: "crm", category: "all", tech: "all", stage: "all" })).toBe(
      true,
    );
    expect(
      countActiveProjectFilters({ category: "frontend", tech: "React", stage: "concept" }),
    ).toBe(3);

    expect(getPaginationItems(2, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPaginationItems(1, 1)).toEqual([1]);
    expect(getPaginationItems(1, 12)).toEqual([1, 2, "ellipsis", 12]);
    expect(getPaginationItems(6, 12)).toEqual([1, "ellipsis", 5, 6, 7, "ellipsis", 12]);
    expect(getPaginationItems(11, 12)).toEqual([1, "ellipsis", 10, 11, 12]);
    expect(getPaginationItems(2, 12)).toEqual([1, 2, 3, "ellipsis", 12]);
    expect(getPaginationItems(99, 12)).toEqual([1, "ellipsis", 11, 12]);
  });
});
