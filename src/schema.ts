import { z } from "zod";

const elementBaseSchema = z.object({
  id: z.string().min(1),
  xMm: z.number(),
  yMm: z.number(),
  widthMm: z.number().positive(),
  heightMm: z.number().positive(),
  rotation: z.number().min(-360).max(360).optional(),
  opacity: z.number().min(0).max(1).optional(),
});

export const textElementSchema = elementBaseSchema.extend({
  type: z.literal("text"),
  /** Text may contain bindings such as {{person.firstName}}. */
  text: z.string(),
  fontFamily: z.string().optional(),
  /** Font size in points (1pt = 0.3528mm). */
  fontSizePt: z.number().positive().max(300).optional(),
  fontWeight: z.enum(["normal", "bold"]).optional(),
  fontStyle: z.enum(["normal", "italic"]).optional(),
  color: z.string().optional(),
  align: z.enum(["left", "center", "right"]).optional(),
  verticalAlign: z.enum(["top", "middle", "bottom"]).optional(),
  /** Multiplier of the font size. Defaults to 1.2. */
  lineHeight: z.number().positive().max(5).optional(),
});

export const imageElementSchema = elementBaseSchema.extend({
  type: z.literal("image"),
  source: z.enum(["url", "binding"]),
  value: z.string(),
  fit: z.enum(["cover", "contain", "fill"]).optional(),
});

export const rectElementSchema = elementBaseSchema.extend({
  type: z.literal("rect"),
  fill: z.string().optional(),
  stroke: z.string().optional(),
  strokeWidthMm: z.number().nonnegative().optional(),
  borderRadiusMm: z.number().nonnegative().optional(),
});

export const ellipseElementSchema = elementBaseSchema.extend({
  type: z.literal("ellipse"),
  fill: z.string().optional(),
  stroke: z.string().optional(),
  strokeWidthMm: z.number().nonnegative().optional(),
});

export const lineElementSchema = elementBaseSchema.extend({
  type: z.literal("line"),
  stroke: z.string().optional(),
  strokeWidthMm: z.number().nonnegative().optional(),
});

export const qrElementSchema = elementBaseSchema.extend({
  type: z.literal("qr"),
  /** May be a literal value or a binding such as {{cardNumber}}. */
  value: z.string(),
  foreground: z.string().optional(),
  background: z.string().optional(),
  errorCorrection: z.enum(["L", "M", "Q", "H"]).optional(),
});

export const cardElementSchema = z.discriminatedUnion("type", [
  textElementSchema,
  imageElementSchema,
  rectElementSchema,
  ellipseElementSchema,
  lineElementSchema,
  qrElementSchema,
]);

export const cardLayoutV1Schema = z.object({
  schemaVersion: z.literal(1),
  widthMm: z.number().positive().max(1000),
  heightMm: z.number().positive().max(1000),
  background: z.string().optional(),
  elements: z.array(cardElementSchema),
});

export type CardLayoutV1 = z.infer<typeof cardLayoutV1Schema>;
export type CardElement = z.infer<typeof cardElementSchema>;
export type TextElement = z.infer<typeof textElementSchema>;
export type ImageElement = z.infer<typeof imageElementSchema>;
export type RectElement = z.infer<typeof rectElementSchema>;
export type EllipseElement = z.infer<typeof ellipseElementSchema>;
export type LineElement = z.infer<typeof lineElementSchema>;
export type QrElement = z.infer<typeof qrElementSchema>;

export function validateLayout(input: unknown): CardLayoutV1 {
  return cardLayoutV1Schema.parse(input);
}
