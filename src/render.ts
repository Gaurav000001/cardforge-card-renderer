import QRCode from "qrcode";

import { resolveBindings, resolveValue } from "./resolve.js";
import type {
  CardElement,
  CardLayoutV1,
  EllipseElement,
  ImageElement,
  LineElement,
  QrElement,
  RectElement,
  RenderData,
  RenderOptions,
  TextElement,
} from "./types.js";

/** 1 point = 25.4 / 72 millimetres. */
const PT_TO_MM = 25.4 / 72;

const DEFAULT_FONT_FAMILY = "Inter, Arial, sans-serif";
const DEFAULT_TEXT_COLOR = "#111827";
const DEFAULT_SHAPE_COLOR = "#111827";

function num(value: number): string {
  if (Number.isInteger(value)) {
    return String(value);
  }

  return value
    .toFixed(3)
    .replace(/0+$/, "")
    .replace(/\.$/, "");
}

function escapeText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttribute(value: string): string {
  return escapeText(value).replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function renderText(element: TextElement, data: RenderData): string {
  const text = resolveBindings(element.text, data);

  if (text.length === 0) {
    return "";
  }

  const fontSizeMm = (element.fontSizePt ?? 10) * PT_TO_MM;
  const lineHeight = (element.lineHeight ?? 1.2) * fontSizeMm;
  const lines = text.split(/\r?\n/);
  const totalHeight = lines.length * lineHeight;

  let startY = 0;

  if (element.verticalAlign === "middle") {
    startY = (element.heightMm - totalHeight) / 2;
  } else if (element.verticalAlign === "bottom") {
    startY = element.heightMm - totalHeight;
  }

  const anchor =
    element.align === "center"
      ? "middle"
      : element.align === "right"
        ? "end"
        : "start";

  const x =
    element.align === "center"
      ? element.widthMm / 2
      : element.align === "right"
        ? element.widthMm
        : 0;

  const family = element.fontFamily ?? DEFAULT_FONT_FAMILY;
  const color = element.color ?? DEFAULT_TEXT_COLOR;
  // Using the alphabetic baseline keeps text rendering consistent in browsers
  // and in the server-side SVG rasterizer. 0.8em is a good approximation of
  // the ascent for the bundled fonts.
  const baselineOffset = fontSizeMm * 0.8;

  return lines
    .map((line, index) => {
      const y = startY + index * lineHeight + baselineOffset;

      return `<text x="${num(x)}" y="${num(y)}" font-family="${escapeAttribute(
        family,
      )}" font-size="${num(fontSizeMm)}" font-weight="${
        element.fontWeight ?? "normal"
      }" font-style="${element.fontStyle ?? "normal"}" fill="${escapeAttribute(
        color,
      )}" text-anchor="${anchor}" xml:space="preserve">${escapeText(
        line,
      )}</text>`;
    })
    .join("");
}

function renderImage(
  element: ImageElement,
  data: RenderData,
  options: RenderOptions,
): string {
  const value =
    element.source === "binding"
      ? resolveValue(element.value, data)
      : element.value;

  if (!value) {
    return "";
  }

  const href = options.imageResolver ? options.imageResolver(value) : value;

  const preserveAspectRatio =
    element.fit === "cover"
      ? "xMidYMid slice"
      : element.fit === "fill"
        ? "none"
        : "xMidYMid meet";

  return `<image href="${escapeAttribute(
    href,
  )}" x="0" y="0" width="${num(element.widthMm)}" height="${num(
    element.heightMm,
  )}" preserveAspectRatio="${preserveAspectRatio}" />`;
}

function renderRect(element: RectElement): string {
  const radius = element.borderRadiusMm
    ? ` rx="${num(element.borderRadiusMm)}"`
    : "";

  return `<rect x="0" y="0" width="${num(element.widthMm)}" height="${num(
    element.heightMm,
  )}"${radius} fill="${escapeAttribute(
    element.fill ?? "none",
  )}" stroke="${escapeAttribute(
    element.stroke ?? "none",
  )}" stroke-width="${num(element.strokeWidthMm ?? 0)}" />`;
}

function renderEllipse(element: EllipseElement): string {
  return `<ellipse cx="${num(element.widthMm / 2)}" cy="${num(
    element.heightMm / 2,
  )}" rx="${num(element.widthMm / 2)}" ry="${num(
    element.heightMm / 2,
  )}" fill="${escapeAttribute(
    element.fill ?? "none",
  )}" stroke="${escapeAttribute(
    element.stroke ?? "none",
  )}" stroke-width="${num(element.strokeWidthMm ?? 0)}" />`;
}

function renderLine(element: LineElement): string {
  // A line is drawn horizontally through the middle of its element box.
  const y = element.heightMm / 2;

  return `<line x1="0" y1="${num(y)}" x2="${num(element.widthMm)}" y2="${num(
    y,
  )}" stroke="${escapeAttribute(
    element.stroke ?? DEFAULT_SHAPE_COLOR,
  )}" stroke-width="${num(element.strokeWidthMm ?? 0.3)}" />`;
}

function renderQr(element: QrElement, data: RenderData): string {
  const value = resolveValue(element.value, data);

  if (!value) {
    return "";
  }

  const qr = QRCode.create(value, {
    errorCorrectionLevel: element.errorCorrection ?? "M",
  });

  const size = qr.modules.size;
  const cell = Math.min(element.widthMm, element.heightMm) / size;
  const offsetX = (element.widthMm - cell * size) / 2;
  const offsetY = (element.heightMm - cell * size) / 2;

  const parts: string[] = [];

  if (element.background && element.background !== "none") {
    parts.push(
      `<rect x="0" y="0" width="${num(element.widthMm)}" height="${num(
        element.heightMm,
      )}" fill="${escapeAttribute(element.background)}" />`,
    );
  }

  parts.push(
    `<g fill="${escapeAttribute(element.foreground ?? "#000000")}">`,
  );

  // Merge horizontal runs of modules into one rect to keep the SVG small.
  for (let row = 0; row < size; row++) {
    let runStart = -1;

    for (let column = 0; column <= size; column++) {
      const on =
        column < size && qr.modules.data[row * size + column] === 1;

      if (on && runStart === -1) {
        runStart = column;
      }

      if (!on && runStart !== -1) {
        const x = offsetX + runStart * cell;
        const y = offsetY + row * cell;
        const width = (column - runStart) * cell;

        parts.push(
          `<rect x="${num(x)}" y="${num(y)}" width="${num(
            width,
          )}" height="${num(cell)}" />`,
        );

        runStart = -1;
      }
    }
  }

  parts.push("</g>");

  return parts.join("");
}

function renderElement(
  element: CardElement,
  data: RenderData,
  options: RenderOptions,
): string {
  const rotation = element.rotation ?? 0;
  const rotationPart =
    rotation === 0
      ? ""
      : ` rotate(${num(rotation)} ${num(element.widthMm / 2)} ${num(
          element.heightMm / 2,
        )})`;

  const transform = `translate(${num(element.xMm)} ${num(element.yMm)})${rotationPart}`;
  const opacity =
    element.opacity !== undefined ? ` opacity="${num(element.opacity)}"` : "";

  let body = "";

  switch (element.type) {
    case "text":
      body = renderText(element, data);
      break;
    case "image":
      body = renderImage(element, data, options);
      break;
    case "rect":
      body = renderRect(element);
      break;
    case "ellipse":
      body = renderEllipse(element);
      break;
    case "line":
      body = renderLine(element);
      break;
    case "qr":
      body = renderQr(element, data);
      break;
  }

  return `<g transform="${transform}"${opacity}>${body}</g>`;
}

/**
 * Renders a layout to an SVG string. The SVG uses millimetres as its user
 * units, so one SVG unit always equals one millimetre regardless of the
 * output resolution.
 */
export function renderCardSvg(
  layout: CardLayoutV1,
  data: RenderData = {},
  options: RenderOptions = {},
): string {
  const elements = layout.elements.map((element) =>
    renderElement(element, data, options),
  );

  const background = layout.background
    ? `<rect x="0" y="0" width="${num(layout.widthMm)}" height="${num(
        layout.heightMm,
      )}" fill="${escapeAttribute(layout.background)}" />`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${num(
    layout.widthMm,
  )}mm" height="${num(layout.heightMm)}mm" viewBox="0 0 ${num(
    layout.widthMm,
  )} ${num(layout.heightMm)}">${background}${elements.join("")}</svg>`;
}
