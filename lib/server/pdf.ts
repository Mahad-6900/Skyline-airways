/** Minimal, dependency-free PDF writer for e-tickets. */
export type PdfLine = {
  text: string;
  size?: number;
  bold?: boolean;
  x?: number;
  y: number;
  color?: [number, number, number];
};

function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, "");
}

export function buildPdf(lines: PdfLine[]): Buffer {
  const stream = lines
    .map((line) => {
      const size = line.size ?? 11;
      const font = line.bold ? "/F2" : "/F1";
      const [r, g, b] = line.color ?? [0.05, 0.11, 0.1];
      return [
        "BT",
        `${font} ${size} Tf`,
        `${r} ${g} ${b} rg`,
        `1 0 0 1 ${line.x ?? 48} ${line.y} Tm`,
        `(${escapeText(line.text)}) Tj`,
        "ET",
      ].join("\n");
    })
    .join("\n");

  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];

  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefStart = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((offset) => {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return Buffer.from(pdf, "latin1");
}
