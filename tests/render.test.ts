import { describe, expect, it } from "vitest";

import {
  cardLayoutV1Schema,
  listBindings,
  renderCardSvg,
  resolveBindings,
} from "../src/index";

const data = {
  person: {
    firstName: "Asha",
    lastName: "Kumar",
  },
  organization: {
    name: "Springfield High",
  },
  cardNumber: "SCH-2026-000001",
};

describe("resolveBindings", () => {
  it("replaces known values and leaves missing ones empty", () => {
    expect(
      resolveBindings("{{person.firstName}} {{missing.value}}", data),
    ).toBe("Asha ");
  });

  it("lists binding paths without duplicates", () => {
    expect(listBindings("{{a}} {{b.c}} {{a}}")).toEqual(["a", "b.c"]);
  });
});

describe("renderCardSvg", () => {
  it("renders text and shapes using millimetre units", () => {
    const layout = cardLayoutV1Schema.parse({
      schemaVersion: 1,
      widthMm: 85.6,
      heightMm: 54,
      background: "#ffffff",
      elements: [
        {
          id: "panel",
          type: "rect",
          xMm: 0,
          yMm: 0,
          widthMm: 85.6,
          heightMm: 22,
          fill: "#0f172a",
        },
        {
          id: "name",
          type: "text",
          xMm: 4,
          yMm: 5,
          widthMm: 60,
          heightMm: 10,
          text: "{{person.firstName}} {{person.lastName}}",
          fontSizePt: 14,
          color: "#ffffff",
        },
        {
          id: "organization",
          type: "text",
          xMm: 4,
          yMm: 28,
          widthMm: 60,
          heightMm: 6,
          text: "{{organization.name}}",
          fontSizePt: 9,
          align: "center",
          verticalAlign: "middle",
        },
        {
          id: "divider",
          type: "line",
          xMm: 4,
          yMm: 26,
          widthMm: 60,
          heightMm: 0.5,
          strokeWidthMm: 0.3,
        },
      ],
    });

    const svg = renderCardSvg(layout, data);

    expect(svg).toContain('width="85.6mm"');
    expect(svg).toContain('viewBox="0 0 85.6 54"');
    expect(svg).toContain("Asha Kumar");
    expect(svg).toContain("Springfield High");
    expect(svg).toContain("<line");
    expect(svg).toMatchSnapshot();
  });

  it("renders a QR code as vector rectangles", () => {
    const layout = cardLayoutV1Schema.parse({
      schemaVersion: 1,
      widthMm: 54,
      heightMm: 54,
      elements: [
        {
          id: "qr",
          type: "qr",
          xMm: 4,
          yMm: 4,
          widthMm: 20,
          heightMm: 20,
          value: "{{cardNumber}}",
        },
      ],
    });

    const svg = renderCardSvg(layout, data);

    expect(svg).toContain('fill="#000000"');
    expect((svg.match(/<rect /g) ?? []).length).toBeGreaterThan(5);
  });

  it("renders images through the resolver", () => {
    const layout = cardLayoutV1Schema.parse({
      schemaVersion: 1,
      widthMm: 54,
      heightMm: 54,
      elements: [
        {
          id: "photo",
          type: "image",
          xMm: 4,
          yMm: 4,
          widthMm: 20,
          heightMm: 24,
          source: "url",
          value: "/api/attachments/1",
          fit: "cover",
        },
      ],
    });

    const svg = renderCardSvg(layout, data, {
      imageResolver: () => "data:image/png;base64,AAAA",
    });

    expect(svg).toContain('href="data:image/png;base64,AAAA"');
    expect(svg).toContain('preserveAspectRatio="xMidYMid slice"');
  });

  it("escapes XML special characters", () => {
    const layout = cardLayoutV1Schema.parse({
      schemaVersion: 1,
      widthMm: 54,
      heightMm: 54,
      elements: [
        {
          id: "text",
          type: "text",
          xMm: 0,
          yMm: 0,
          widthMm: 50,
          heightMm: 10,
          text: "A & B < C",
        },
      ],
    });

    expect(renderCardSvg(layout, {})).toContain("A &amp; B &lt; C");
  });
});

describe("validateLayout", () => {
  it("rejects an unsupported schema version", () => {
    expect(() =>
      cardLayoutV1Schema.parse({
        schemaVersion: 2,
        widthMm: 54,
        heightMm: 54,
        elements: [],
      }),
    ).toThrow();
  });
});
