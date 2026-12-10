# @gaurav-ganguly/cardforge-card-renderer

Pure TypeScript renderer for CardForge ID card layouts. It turns a layout JSON
into SVG, using millimetres as its coordinate system, so the same layout looks
identical in the browser designer and in the server-side print output.

## Install

```bash
npm install @gaurav-ganguly/cardforge-card-renderer
```

## Usage

```ts
import {
  cardLayoutV1Schema,
  renderCardSvg,
  type CardLayoutV1,
} from "@gaurav-ganguly/cardforge-card-renderer";

const layout: CardLayoutV1 = cardLayoutV1Schema.parse({
  schemaVersion: 1,
  widthMm: 85.6, // CR80
  heightMm: 54,
  background: "#ffffff",
  elements: [
    {
      id: "name",
      type: "text",
      xMm: 5,
      yMm: 6,
      widthMm: 50,
      heightMm: 8,
      text: "{{person.firstName}} {{person.lastName}}",
      fontSizePt: 12,
      fontWeight: "bold",
    },
  ],
});

const svg = renderCardSvg(layout, {
  person: { firstName: "Asha", lastName: "Kumar" },
});
```

## Concepts

- **Units:** every coordinate and size is in millimetres. The root SVG is
  emitted as `width="85.6mm"`, and the `viewBox` uses the same numbers.
- **Bindings:** strings may contain `{{path.to.value}}` placeholders. Missing
  values render as an empty string.
- **Elements:** `text`, `image`, `rect`, `ellipse`, `line`, `qr`.
- **Images:** pass an `imageResolver` to convert authenticated URLs or storage
  keys into data URLs before rendering.
- **QR codes:** rendered as vector rectangles, so they stay crisp at any size.

## Element reference

| Type | Important fields |
|---|---|
| `text` | `text`, `fontSizePt`, `fontWeight`, `align`, `verticalAlign`, `lineHeight`, `color` |
| `image` | `source` (`url` or `binding`), `value`, `fit` (`cover`, `contain`, `fill`) |
| `rect` | `fill`, `stroke`, `strokeWidthMm`, `borderRadiusMm` |
| `ellipse` | `fill`, `stroke`, `strokeWidthMm` |
| `line` | `stroke`, `strokeWidthMm` (horizontal through the box centre) |
| `qr` | `value`, `foreground`, `background`, `errorCorrection` |

## Scripts

```bash
npm test
npm run typecheck
npm run build
```

## Roadmap

- Barcode elements (Code 128, Code 39)
- Text auto-wrapping with real font metrics
- Bundled fonts for identical metrics on every machine
- Vector SVG → PDF helpers for the backend
