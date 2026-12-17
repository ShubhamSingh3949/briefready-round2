import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import type { ReviewResult } from "../types";
import {
  buildExportData,
  formatFindingMeta,
  formatPriorityLabel,
} from "./shared";

function makeHeading(text: string, level: (typeof HeadingLevel)[keyof typeof HeadingLevel]) {
  return new Paragraph({
    text,
    heading: level,
    spacing: { before: 220, after: 100 },
  });
}

function makeParagraph(text: string, opts: { bold?: boolean; italic?: boolean; spacingAfter?: number } = {}) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  return new Paragraph({
    spacing: { after: opts.spacingAfter ?? 100 },
    children: lines.flatMap((line, idx) => {
      const runs = [
        new TextRun({
          text: line,
          bold: opts.bold,
          italics: opts.italic,
          size: 21,
          font: "Calibri",
        }),
      ];
      if (idx < lines.length - 1) {
        runs.push(new TextRun({ break: 1 }));
      }
      return runs;
    }),
  });
}

function makeBullet(text: string, opts: { boldPrefix?: string } = {}) {
  const children: TextRun[] = [];
  if (opts.boldPrefix) {
    children.push(
      new TextRun({
        text: opts.boldPrefix,
        bold: true,
        size: 21,
        font: "Calibri",
      }),
    );
  }
  children.push(
    new TextRun({
      text,
      size: 21,
      font: "Calibri",
    }),
  );
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { after: 70 },
    children,
  });
}

export async function generateBriefDocxBlob(
  result: ReviewResult,
  originalRequest: string,
  now: Date = new Date(),
): Promise<Blob> {
  const data = buildExportData(result, originalRequest, now);

  const summaryTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          "Generated Date",
          "Confirmed",
          "Unclear (TBC)",
          "Missing (TBC)",
        ].map(
          (header) =>
            new TableCell({
              shading: { type: ShadingType.CLEAR, fill: "0F766E" },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 1, color: "CBD5E1" },
                bottom: { style: BorderStyle.SINGLE, size: 1, color: "CBD5E1" },
                left: { style: BorderStyle.SINGLE, size: 1, color: "CBD5E1" },
                right: { style: BorderStyle.SINGLE, size: 1, color: "CBD5E1" },
              },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: header,
                      bold: true,
                      color: "FFFFFF",
                      size: 19,
                      font: "Calibri",
                    }),
                  ],
                }),
              ],
            }),
        ),
      }),
      new TableRow({
        children: [
          data.generatedDate,
          String(data.confirmedFindings.length),
          String(data.unclearFindings.length),
          String(data.missingFindings.length),
        ].map(
          (val) =>
            new TableCell({
              borders: {
                top: { style: BorderStyle.SINGLE, size: 1, color: "CBD5E1" },
                bottom: { style: BorderStyle.SINGLE, size: 1, color: "CBD5E1" },
                left: { style: BorderStyle.SINGLE, size: 1, color: "CBD5E1" },
                right: { style: BorderStyle.SINGLE, size: 1, color: "CBD5E1" },
              },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({ text: val, size: 20, font: "Calibri" }),
                  ],
                }),
              ],
            }),
        ),
      }),
    ],
  });

  const children: Array<Paragraph | Table> = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: "BriefReady — Project Brief Draft",
          bold: true,
          size: 34,
          color: "0F172A",
          font: "Calibri",
        }),
      ],
    }),
    makeParagraph(
      "Evidence-backed brief generated from Confirmed findings only. Unresolved items remain marked 'To be confirmed'.",
      { italic: true, spacingAfter: 140 },
    ),
    summaryTable,

    makeHeading("1. Project Overview (Confirmed)", HeadingLevel.HEADING_1),
    makeParagraph(data.overview),

    makeHeading("2. Confirmed Requirements", HeadingLevel.HEADING_1),
    makeHeading("Deliverables", HeadingLevel.HEADING_2),
    ...data.deliverables.map((d) => makeBullet(d)),
  ];

  if (data.confirmedDetails.length > 0) {
    children.push(
      makeHeading("Features & Scope Notes", HeadingLevel.HEADING_2),
      ...data.confirmedDetails.map((d) => makeBullet(d)),
    );
  }

  children.push(
    makeHeading("Timeline & Dates", HeadingLevel.HEADING_2),
    makeParagraph(data.timeline),
    makeHeading("Constraints & Budget", HeadingLevel.HEADING_2),
    makeParagraph(data.constraintsAndBudget),
    makeHeading("Responsibilities", HeadingLevel.HEADING_2),
    makeParagraph(data.responsibilities),

    makeHeading("3. Unclear Requirements (To Be Confirmed)", HeadingLevel.HEADING_1),
    ...(data.unclearFindings.length === 0
      ? [makeParagraph("None flagged.")]
      : data.unclearFindings.flatMap((item) => [
          makeBullet(
            ` (${formatFindingMeta(item)}) — To be confirmed`,
            { boldPrefix: item.title },
          ),
          makeParagraph(
            `Detail: ${item.detail} | Decision needed: ${item.clarificationNeeded || "Clarify with client."}`,
            { spacingAfter: 80 },
          ),
        ])),

    makeHeading("4. Missing Information (To Be Confirmed)", HeadingLevel.HEADING_1),
    ...(data.missingFindings.length === 0
      ? [makeParagraph("None flagged.")]
      : data.missingFindings.map((item) =>
          makeBullet(
            ` (${formatFindingMeta(item)}) — To be confirmed: ${item.clarificationNeeded || item.detail}`,
            { boldPrefix: item.title },
          ),
        )),

    makeHeading("5. Deliverables Checklist (Confirmed Only)", HeadingLevel.HEADING_1),
    ...(data.checklist.length === 0
      ? [makeBullet("[ ] To be confirmed (no explicit deliverables confirmed yet)")]
      : data.checklist.map((item) =>
          makeBullet(`[${item.checked ? "x" : " "}] ${item.text}`),
        )),

    makeHeading("6. Client Clarification Questions", HeadingLevel.HEADING_1),
    ...(data.questions.length === 0
      ? [makeParagraph("No open questions listed.")]
      : data.questions.flatMap((q, idx) => [
          makeBullet(
            ` ${q.question || "To be completed"}`,
            { boldPrefix: `${idx + 1}. [${formatPriorityLabel(q.priority)}]` },
          ),
          ...(q.reason
            ? [makeParagraph(`Reason: ${q.reason}`, { italic: true, spacingAfter: 70 })]
            : []),
        ])),

    makeHeading("7. Verified Evidence References", HeadingLevel.HEADING_1),
    ...(data.evidenceRefs.length === 0
      ? [makeParagraph("No verified source passages attached.")]
      : data.evidenceRefs.flatMap((ref) => [
          makeParagraph(`${ref.findingTitle} (${ref.status.toUpperCase()})`, {
            bold: true,
            spacingAfter: 40,
          }),
          ...ref.spans.map((span) =>
            makeBullet(
              `[${span.start !== null && span.end !== null ? `Chars ${span.start}–${span.end}` : "Verified"}] "${span.matchedPassage ?? span.quote}"`,
            ),
          ),
        ])),
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1080,
              right: 1080,
              bottom: 1080,
              left: 1080,
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: "BriefReady  |  Page ",
                    size: 17,
                    color: "64748B",
                    font: "Calibri",
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 17,
                    color: "64748B",
                    font: "Calibri",
                  }),
                  new TextRun({
                    text: " of ",
                    size: 17,
                    color: "64748B",
                    font: "Calibri",
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 17,
                    color: "64748B",
                    font: "Calibri",
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}
