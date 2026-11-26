// Guide des tailles : un tableau de cinq colonnes au plus, et un conseil.
// Sur téléphone, le tableau défile de côté au lieu de déborder.

import type { ReactNode } from "react";
import { hasPlainText, SECTION_HEADING } from "@/blocks/plain-text";
import { Section } from "@/blocks/Section";
import { colorProps, DEFAULT_SECTION_STYLE, DEFAULT_TYPOGRAPHY, SECTION_TITLE_SIZES, sectionTone, TEXT_AUTO, TEXT_SIZES } from "@/blocks/style";
import { SIZE_COLUMNS, type SizeColumn, type SizeGuideProps, type SizeRow } from "./schema";

/** Colonnes qui ont un en-tête ou au moins une case remplie. */
export function visibleColumns(headers: SizeRow, rows: readonly SizeRow[]): SizeColumn[] {
  return SIZE_COLUMNS.filter((column) => hasPlainText(headers[column]) || rows.some((row) => hasPlainText(row[column])));
}

type Props = Omit<SizeGuideProps, "id" | "typography" | "style" | "title"> & { title: ReactNode } & Partial<Pick<SizeGuideProps, "typography" | "style">>;

const DEFAULTS = { tone: "light" as const, className: "", padding: "py-10", width: "max-w-3xl" };

const TABLE = {
  light: { head: "bg-brand-soft", rule: "border-line" },
  dark: { head: "bg-white/10", rule: "border-white/15" },
} as const;

export function SizeGuide({ title, headers, rows, note, typography = DEFAULT_TYPOGRAPHY, style = DEFAULT_SECTION_STYLE }: Props) {
  const columns = visibleColumns(headers, rows);
  const lines = rows.filter((row) => columns.some((column) => hasPlainText(row[column])));
  if (columns.length === 0 && !hasPlainText(title)) return null;
  const tone = sectionTone(style, DEFAULTS.tone);
  const titleColor = colorProps(typography.titleColor, TEXT_AUTO[tone].title);
  const textColor = colorProps(typography.textColor, TEXT_AUTO[tone].text);
  const hasHeaders = columns.some((column) => hasPlainText(headers[column]));

  return (
    <Section style={style} defaults={DEFAULTS} inner="flex flex-col gap-5">
      {hasPlainText(title) && (
        <h2 dir="auto" className={`${SECTION_HEADING} text-center ${SECTION_TITLE_SIZES[typography.titleSize]} ${titleColor.className}`} style={titleColor.style}>
          {title}
        </h2>
      )}
      {columns.length > 0 && (
        <div className={`overflow-x-auto rounded-card border ${TABLE[tone].rule}`}>
          <table className={`w-full border-collapse text-center ${TEXT_SIZES[typography.textSize]} ${textColor.className}`} style={textColor.style}>
            {hasHeaders && (
              <thead className={TABLE[tone].head}>
                <tr>
                  {columns.map((column) => (
                    <th key={column} scope="col" dir="auto" className={`px-3 py-2.5 font-bold whitespace-nowrap ${titleColor.className}`} style={titleColor.style}>
                      {headers[column]}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {lines.map((row, index) => (
                <tr key={index} className={`border-t ${TABLE[tone].rule}`}>
                  {columns.map((column, columnIndex) => (
                    <td key={column} dir="auto" className={`px-3 py-2 whitespace-nowrap ${columnIndex === 0 ? "font-semibold" : ""}`}>
                      {row[column]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {hasPlainText(note) && (
        <p dir="auto" className={`text-center text-[14px] leading-relaxed ${textColor.className}`} style={textColor.style}>
          {note}
        </p>
      )}
    </Section>
  );
}
