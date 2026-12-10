import type { RenderData } from "./types.js";

const BINDING_PATTERN = /\{\{\s*([A-Za-z0-9_.]+)\s*\}\}/g;

function readPath(data: RenderData, path: string): unknown {
  let current: unknown = data;

  for (const key of path.split(".")) {
    if (typeof current !== "object" || current === null) {
      return undefined;
    }

    current = (current as Record<string, unknown>)[key];
  }

  return current;
}

/**
 * Replaces every {{a.b}} placeholder with the matching value. Unknown or
 * non-primitive values become an empty string, which is what a printed card
 * should show instead of "undefined".
 */
export function resolveBindings(template: string, data: RenderData): string {
  return template.replace(BINDING_PATTERN, (_match, path: string) => {
    const value = readPath(data, path);

    if (typeof value === "string") {
      return value;
    }

    if (typeof value === "number" || typeof value === "boolean") {
      return String(value);
    }

    return "";
  });
}

/** Returns the binding paths used by a text template, without duplicates. */
export function listBindings(template: string): string[] {
  const found = new Set<string>();

  for (const match of template.matchAll(BINDING_PATTERN)) {
    const path = match[1];

    if (path) {
      found.add(path);
    }
  }

  return [...found];
}

/** Resolves a value that may be a binding path or a literal string. */
export function resolveValue(value: string, data: RenderData): string {
  if (value.includes("{{")) {
    return resolveBindings(value, data);
  }

  return resolveBindings(`{{${value}}}`, data);
}
