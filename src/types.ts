export type {
  CardElement,
  CardLayoutV1,
  EllipseElement,
  ImageElement,
  LineElement,
  QrElement,
  RectElement,
  TextElement,
} from "./schema.js";

/** Data available to bindings, for example `{ person: { firstName: "Asha" } }`. */
export type RenderData = Record<string, unknown>;

export interface RenderOptions {
  /**
   * Called for every image URL before it is written to the SVG. Use it to
   * convert authenticated URLs to data URLs or signed links.
   */
  imageResolver?: (value: string) => string;
}
