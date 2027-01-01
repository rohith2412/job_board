// Turns a PDF or Word resume into lines of text and the addresses of its links. All of it happens in this browser.
async function readPdf(bytes) {
  const pdfjs = await import("./vendor/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL("vendor/pdf.worker.min.mjs");
  const task = pdfjs.getDocument({ data: bytes, isEvalSupported: false });
  try {
    const pdf = await task.promise;
    const lines = [];
    const links = [];
    for (let n = 1; n <= Math.min(pdf.numPages, 4); n++) {
      const page = await pdf.getPage(n);
      const { items } = await page.getTextContent();
      // Words at the same height are one line, whatever order the file has them in.
      const rows = [];
      for (const item of items) {
        if (!item.str?.trim()) continue;
        const [, , , , x, y] = item.transform;
        const row = rows.find((r) => Math.abs(r.y - y) < Math.max(2, item.height * 0.35));
        const word = { x, end: x + item.width, text: item.str, size: item.height || 10 };
        if (row) row.words.push(word);
        else rows.push({ y, words: [word] });
      }
      rows.sort((a, b) => b.y - a.y);
      for (const { words } of rows) {
        words.sort((a, b) => a.x - b.x);
        lines.push(words.map((w, i) => {
          const gap = i ? w.x - words[i - 1].end : 0;
          return (gap > w.size * 1.5 ? " | " : gap > w.size * 0.12 ? " " : "") + w.text;
        }).join(""));
      }
      links.push(...(await page.getAnnotations()).map((a) => a.url).filter(Boolean));
    }
    return { lines, links };
  } finally {
    await task.destroy();
  }
}

// A .docx is a zip; this takes single files out of it.
async function unzip(bytes, wanted) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("Not a Word file");
  let at = view.getUint32(end + 16, true);
  const out = {};
  for (let i = view.getUint16(end + 10, true); i > 0; i--) {
    const size = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength));
    if (wanted.includes(name)) {
      const local = view.getUint32(at + 42, true);
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = new Blob([bytes.subarray(start, start + size)]);
      out[name] = await new Response(view.getUint16(at + 10, true) === 8 ? data.stream().pipeThrough(new DecompressionStream("deflate-raw")) : data).text();
    }
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return out;
}

async function readWord(bytes) {
  const files = await unzip(bytes, ["word/document.xml", "word/_rels/document.xml.rels"]);
  const xml = (text) => new DOMParser().parseFromString(text ?? "<x/>", "application/xml");
  const lines = [...xml(files["word/document.xml"]).getElementsByTagName("w:p")].flatMap((p) =>
    [...p.getElementsByTagName("*")].map((n) => (n.nodeName === "w:t" ? n.textContent : n.nodeName === "w:tab" && n.parentNode.nodeName === "w:r" ? " | " : n.nodeName === "w:br" ? "\n" : "")).join("").split("\n"),
  );
  const links = [...xml(files["word/_rels/document.xml.rels"]).getElementsByTagName("Relationship")].filter((r) => r.getAttribute("TargetMode") === "External").map((r) => r.getAttribute("Target"));
  return { lines, links };
}

export async function readResume(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return /\.pdf$/i.test(file.name) ? readPdf(bytes) : /\.docx$/i.test(file.name) ? readWord(bytes) : { lines: [], links: [] };
}
