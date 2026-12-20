export type Cell = { text: string; colspan: number; rowspan: number };
export type Table = { kind: "table"; rows: Cell[][]; headerRows: number; footer: boolean; formatting?: TableFormatting };
export type Block = Table | { kind: "paragraph"; text: string };
export type Settings = { direction: "rtl" | "ltr"; numeric: boolean; inline: boolean; header: boolean; footer: boolean; output?: "document" | "fragment" };
export type TableFormatting = Partial<Omit<Settings, "output">> & { headerRows?: number; hasFooter?: boolean };
export type Sheet = { id: string; name: string; blocks: Block[]; settings: Settings; selected: number };
export const defaults: Settings = { direction: "rtl", numeric: true, inline: true, header: true, footer: true };
const cell = (text: string, colspan = 1, rowspan = 1): Cell => ({ text, colspan, rowspan });
const totalPattern = /^(جمع(\s*کل)?|مجموع|total|grand total|sum)\s*[:：]?$/i;
const isTotal = (row: Cell[]) => row.some(c => totalPattern.test(c.text.trim()));
const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const content = (text: string) => escape(text).replace(/\r?\n/g, "<br>");
const numericPattern = /^[\s\d\u06f0-\u06f9\u0660-\u0669.,/\-+%٪٬٫،()]+$/;

export const example: Sheet = {
  id: "example", name: "سند نمونه", selected: 1, settings: { ...defaults },
  blocks: [
    { kind: "paragraph", text: "گزارش واریزی‌ها و مبالغ پرداخت‌شده" },
    { kind: "table", headerRows: 2, footer: true, rows: [
      [cell("ردیف", 1, 2), cell("تاریخ", 1, 2), cell("واریز کننده وجه", 2), cell("جمع", 1, 2), cell("دریافت‌کننده", 1, 2)],
      [cell("خواهان"), cell("فرزند خواهان")],
      ...[
        ["1", "6/8/403", "450.000.000", "", "450.000.000", "نمونه الف"],
        ["2", "7/9/403", "100.000.000", "", "100.000.000", "نمونه الف"],
        ["3", "6/10/403", "80.000.000", "", "80.000.000", "نمونه ب"],
        ["4", "2/11/403", "100.000.000", "", "100.000.000", "نمونه ب"],
        ["5", "13/2/405", "60.000.000", "", "60.000.000", "نمونه ج"],
        ["6", "24/1/405", "", "70.000.000", "70.000.000", "نمونه ج"],
      ].map(row => row.map(value => cell(value))),
      [cell("جمع", 2), cell("790.000.000"), cell("70.000.000"), cell("860.000.000"), cell("")],
    ] },
    { kind: "paragraph", text: "جمع مبالغ مطابق جدول فوق محاسبه شده است." },
  ],
};

export const tableStyle = "width: 100%; border-collapse: collapse; table-layout: fixed;";
const cellStyle = "border: 1px solid #444; padding: 10px 7px; text-align: center; vertical-align: middle; overflow-wrap: anywhere;";
export const documentCss = (direction: Settings["direction"]) => `body { font-family: Tahoma, Arial, sans-serif; direction: ${direction}; margin: 32px; color: #222; }
table { ${tableStyle} }
th, td { ${cellStyle} }
thead th { background: #eee; font-weight: bold; }
tfoot td { font-weight: bold; background: #f5f5f5; }
.num { direction: ltr; unicode-bidi: embed; }
p { white-space: pre-wrap; }
@media print { body { margin: 10mm; } }`;

export function tableHtml(table: Table, settings: Settings) {
  settings = { ...settings, ...table.formatting };
  // A row-spanning cell cannot cross HTML row groups.
  let headerEnd = settings.header ? Math.min(table.formatting?.headerRows ?? table.headerRows, table.rows.length) : 0;
  for (let i = 0; i < headerEnd; i++) {
    for (const c of table.rows[i]) headerEnd = Math.min(table.rows.length, Math.max(headerEnd, i + c.rowspan));
  }
  const last = table.rows.length - 1;
  const footer = settings.footer && (table.formatting?.hasFooter ?? table.footer) && last >= headerEnd &&
    !table.rows.slice(0, last).some((row, i) => row.some(c => i + c.rowspan > last));
  const rows = table.rows.map((row, i) => {
    const tag = i < headerEnd ? "th" : "td";
    const cells = row.map(c => {
      const num = settings.numeric && /[0-9\u06f0-\u06f9\u0660-\u0669]/.test(c.text) && numericPattern.test(c.text);
      const style = cellStyle + (i < headerEnd ? " background: #eee; font-weight: bold;" : footer && i === last ? " background: #f5f5f5; font-weight: bold;" : "") + (num ? " direction: ltr; unicode-bidi: embed;" : "");
      return `      <${tag}${c.colspan > 1 ? ` colspan="${c.colspan}"` : ""}${c.rowspan > 1 ? ` rowspan="${c.rowspan}"` : ""}${num ? ' class="num" dir="ltr"' : ""}${settings.inline ? ` style="${style}"` : ""}>${content(c.text)}</${tag}>`;
    });
    return `    <tr>\n${cells.join("\n")}\n    </tr>`;
  });
  const group = (name: string, rows: string[]) => rows.length ? `  <${name}>\n${rows.join("\n")}\n  </${name}>` : "";
  return `<table dir="${settings.direction}"${settings.inline ? ` style="${tableStyle} font-family: Tahoma, Arial, sans-serif; color: #222;"` : ""}>\n${[group("thead", rows.slice(0, headerEnd)), group("tbody", rows.slice(headerEnd, footer ? last : undefined)), group("tfoot", footer ? rows.slice(last) : [])].filter(Boolean).join("\n")}\n</table>`;
}

export function fragment(blocks: Block[], settings: Settings) {
  return blocks.map(b => b.kind === "table" ? tableHtml(b, settings) : `<p dir="${settings.direction}"${settings.inline ? ' style="font-family: Tahoma, Arial, sans-serif; white-space: pre-wrap;"' : ""}>${content(b.text)}</p>`).join("\n\n");
}

export function formattedText(blocks: Block[], settings: Settings) {
  return blocks.map(block => block.kind === "table" ? tableHtml(block, settings) : block.text).join("\n");
}

export function htmlDocument(blocks: Block[], settings: Settings, title: string) {
  return `<!DOCTYPE html>
<html lang="${settings.direction === "rtl" ? "fa" : "en"}" dir="${settings.direction}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<style>
${documentCss(settings.direction)}
</style>
</head>
<body>
${fragment(blocks, settings)}
</body>
</html>`;
}

export function plainText(blocks: Block[]) {
  return blocks.map(b => b.kind === "paragraph" ? b.text : b.rows.map(r => r.map(c => c.text).join("\t")).join("\n")).join("\n\n");
}

function domText(node: Node): string {
  if (node.nodeType === 3) return node.textContent || "";
  if (node instanceof Element && ["SCRIPT", "STYLE", "IFRAME", "OBJECT", "TEMPLATE", "SVG"].includes(node.tagName)) return "";
  if (node instanceof Element && node.tagName === "BR") return "\n";
  const text = Array.from(node.childNodes).map(domText).join("");
  return node instanceof Element && ["P", "DIV", "LI"].includes(node.tagName) ? text + "\n" : text;
}

export function parseHtml(html: string): Block[] {
  const template = document.createElement("template");
  template.innerHTML = html;
  const blocks: Block[] = [];
  let pending = "";
  const flush = () => { if (pending.trim()) blocks.push({ kind: "paragraph", text: pending.trim() }); pending = ""; };
  const walk = (node: Node) => {
    if (node instanceof HTMLTableElement) {
      flush();
      const rows = Array.from(node.rows).map(row => Array.from(row.cells).map(c => cell(domText(c).trim(), c.colSpan, c.rowSpan || Math.max(1, row.parentElement!.children.length - row.sectionRowIndex))));
      let headerRows = 0;
      for (const row of Array.from(node.rows)) {
        if (row.parentElement?.tagName !== "THEAD" && !Array.from(row.cells).every(c => c.tagName === "TH")) break;
        headerRows++;
      }
      if (rows.length) blocks.push({ kind: "table", rows, headerRows: headerRows || (rows.length > 1 ? 1 : 0), footer: !!node.tFoot || isTotal(rows[rows.length - 1]) });
    } else if (node.nodeType === 3) {
      pending += node.textContent;
    } else if (node instanceof Element && !["SCRIPT", "STYLE", "IFRAME", "OBJECT", "HEAD", "TITLE", "META", "LINK", "TEMPLATE", "SVG"].includes(node.tagName)) {
      if (node.tagName === "BR") pending += "\n";
      else {
        const separate = /^(P|DIV|H[1-6]|LI|SECTION|ARTICLE|BLOCKQUOTE)$/.test(node.tagName);
        if (separate) flush();
        Array.from(node.childNodes).forEach(walk);
        if (separate) flush();
      }
    }
  };
  Array.from(template.content.childNodes).forEach(walk);
  flush();
  return blocks;
}

export function parseText(text: string): Block[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let rows: Cell[][] = [];
  const flush = () => {
    if (rows.length) blocks.push({ kind: "table", rows, headerRows: rows.length > 1 ? 1 : 0, footer: isTotal(rows[rows.length - 1]) });
    rows = [];
  };
  for (const line of lines) {
    if (line.includes("\t")) rows.push(line.split("\t").map(v => cell(v)));
    else { flush(); blocks.push({ kind: "paragraph", text: line }); }
  }
  flush();
  return blocks;
}

// Read a Word XML part from the ZIP central directory.
async function documentXml(data: ArrayBuffer, path = "word/document.xml") {
  const view = new DataView(data);
  let end = data.byteLength - 22;
  const min = Math.max(0, data.byteLength - 65557);
  while (end >= min && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < min) throw new Error("فایل DOCX معتبر نیست. سند را در Word با فرمت DOCX ذخیره و دوباره امتحان کنید.");
  const entries = view.getUint16(end + 10, true);
  let offset = view.getUint32(end + 16, true);
  const buffer = new Uint8Array(data);
  for (let i = 0; i < entries; i++) {
    if (view.getUint32(offset, true) !== 0x02014b50) throw new Error("فایل Word آسیب دیده است.");
    const length = view.getUint16(offset + 28, true);
    const name = new TextDecoder().decode(buffer.subarray(offset + 46, offset + 46 + length));
    if (name === path) {
      const method = view.getUint16(offset + 10, true);
      const size = view.getUint32(offset + 20, true);
      const expanded = view.getUint32(offset + 24, true);
      const local = view.getUint32(offset + 42, true);
      if (expanded > 50 * 1024 * 1024) throw new Error("حجم سند برای پردازش بیش از حد زیاد است.");
      if (view.getUint32(local, true) !== 0x04034b50) throw new Error("فایل Word آسیب دیده است.");
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const bytes = buffer.slice(start, start + size);
      if (method === 0) return new TextDecoder().decode(bytes);
      if (method === 8) return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
      throw new Error("روش فشرده‌سازی فایل پشتیبانی نمی‌شود.");
    }
    offset += 46 + length + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
  }
  if (path === "word/document.xml") throw new Error("محتوای سند Word پیدا نشد.");
  return "";
}

const child = (el: Element | undefined, name: string) => Array.from(el?.children || []).find(c => c.localName === name);
const children = (el: Element, name: string) => Array.from(el.children).filter(c => c.localName === name);
const attr = (el: Element | undefined, key: string) => el?.getAttributeNS(el.namespaceURI, key) ?? el?.getAttribute("w:" + key);
type NumberPrefix = (paragraph: Element) => string;

function numberingPrefix(xml: Document): NumberPrefix {
  const root = xml.documentElement;
  const numbers = new Map(children(root, "num").map(num => [attr(num, "numId"), num]));
  const definitions = new Map(children(root, "abstractNum").map(num => [attr(num, "abstractNumId"), num]));
  const counters = new Map<string, number[]>();
  return paragraph => {
    const properties = child(child(paragraph, "pPr"), "numPr");
    const id = attr(child(properties, "numId"), "val");
    if (!id || id === "0") return "";
    const level = Number(attr(child(properties, "ilvl"), "val") || 0);
    const num = numbers.get(id);
    const definition = definitions.get(attr(child(num, "abstractNumId"), "val"));
    if (!definition || !num || level < 0 || level > 8) return "";
    const getLevel = (index: number) => {
      const override = children(num, "lvlOverride").find(item => Number(attr(item, "ilvl")) === index);
      const base = children(definition, "lvl").find(item => Number(attr(item, "ilvl")) === index);
      const spec = child(override, "lvl") || base;
      return { spec, start: Number(attr(child(override, "startOverride"), "val") ?? attr(child(spec, "start"), "val") ?? 1) };
    };
    const { spec, start } = getLevel(level);
    const pattern = attr(child(spec, "lvlText"), "val");
    if (!pattern) return "";
    const values = counters.get(id) || [];
    values[level] = values[level] === undefined ? start : values[level] + 1;
    values.length = level + 1;
    counters.set(id, values);
    const format = attr(child(spec, "numFmt"), "val");
    if (format === "none") return "";
    const label = pattern.replace(/%([1-9])/g, (_, digit: string) => {
      const index = Number(digit) - 1;
      const item = getLevel(index);
      const value = values[index] ?? item.start;
      const kind = attr(child(item.spec, "numFmt"), "val");
      if (kind === "decimalZero") return String(value).padStart(2, "0");
      if ((kind === "lowerLetter" || kind === "upperLetter") && value >= 1 && value <= 26) return String.fromCharCode((kind === "lowerLetter" ? 96 : 64) + value);
      return String(value);
    }).replace(/[\uE000-\uF8FF]/g, "•");
    return label + (attr(child(spec, "suff"), "val") === "nothing" ? "" : " ");
  };
}

function wordText(el: Element, prefix: NumberPrefix): string {
  if (el.localName === "t") return el.textContent || "";
  if (["br", "cr"].includes(el.localName)) return "\n";
  if (el.localName === "tab") return "\t";
  if (["del", "instrText", "pPr", "rPr", "tcPr", "tblPr", "trPr"].includes(el.localName)) return "";
  const paragraph = el.localName === "p";
  const label = paragraph ? prefix(el) : "";
  return label + Array.from(el.children).map(c => wordText(c, prefix)).join("") + (paragraph ? "\n" : "");
}
const span = (el: Element | undefined) => Math.max(1, Math.min(256, Number(attr(el, "val")) || 1));
function wordTable(el: Element, prefix: NumberPrefix): Table {
  const rows: Cell[][] = [];
  let previous = new Map<number, Cell>();
  let headerRows = 0;
  for (const tr of children(el, "tr")) {
    const row: Cell[] = [];
    let col = 0;
    const merged = new Map<number, Cell>();
    const rowProps = child(tr, "trPr");
    const before = Number(attr(child(rowProps, "gridBefore"), "val")) || 0;
    if (before > 0) { row.push(cell("", before)); col += before; }
    if (headerRows === rows.length && child(rowProps, "tblHeader") && attr(child(rowProps, "tblHeader"), "val") !== "0") headerRows++;
    for (const tc of children(tr, "tc")) {
      const props = child(tc, "tcPr");
      const width = span(child(props, "gridSpan"));
      const vm = child(props, "vMerge");
      const above = previous.get(col);
      if (vm && attr(vm, "val") !== "restart" && above && above.colspan === width) {
        above.rowspan++;
        merged.set(col, above);
        const extra = wordText(tc, prefix).trim();
        if (extra) above.text += "\n" + extra;
      } else {
        const c = cell(wordText(tc, prefix).trimEnd(), width);
        row.push(c);
        if (vm) merged.set(col, c);
      }
      col += width;
    }
    const after = Number(attr(child(rowProps, "gridAfter"), "val")) || 0;
    if (after > 0) row.push(cell("", after));
    rows.push(row);
    previous = merged;
  }
  return { kind: "table", rows, headerRows: headerRows || (rows.length > 1 ? 1 : 0), footer: !!rows.length && isTotal(rows[rows.length - 1]) };
}

export async function parseDocx(file: File): Promise<Block[]> {
  const data = await file.arrayBuffer();
  const parser = new DOMParser();
  const xml = parser.parseFromString(await documentXml(data), "application/xml");
  if (xml.querySelector("parsererror")) throw new Error("خواندن سند Word ممکن نبود.");
  const body = child(xml.documentElement, "body");
  if (!body) throw new Error("سند Word محتوای قابل خواندن ندارد.");
  const numbering = body.getElementsByTagNameNS("*", "numPr").length ? await documentXml(data, "word/numbering.xml") : "";
  const prefix = numbering ? numberingPrefix(parser.parseFromString(numbering, "application/xml")) : () => "";
  const blocks: Block[] = [];
  const walk = (node: Element) => {
    if (node.localName === "p") blocks.push({ kind: "paragraph", text: wordText(node, prefix).replace(/\n$/, "") });
    else if (node.localName === "tbl") blocks.push(wordTable(node, prefix));
    else if (["sdt", "sdtContent", "customXml", "ins"].includes(node.localName)) Array.from(node.children).forEach(walk);
  };
  Array.from(body.children).forEach(walk);
  return blocks;
}


