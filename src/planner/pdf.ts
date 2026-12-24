// A PDF with one picture on each page. Written by hand so no app needs another library for it.

/** Page sizes in points. */
const PAPER = { a4: [595.28, 841.89], letter: [612, 792] };
export interface Shot { jpeg: Blob; width: number; height: number }

export function makePdf(shots: Shot[], paper: keyof typeof PAPER): Blob {
  const parts: (string | Blob)[] = [], starts: number[] = [];
  let at = 0;
  const add = (...bits: (string | Blob)[]) => { for (const b of bits) { parts.push(b); at += typeof b === 'string' ? b.length : b.size; } };
  const obj = (n: number, ...bits: (string | Blob)[]) => { starts[n] = at; add(`${n} 0 obj\n`, ...bits, '\nendobj\n'); };
  add('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${shots.length} /Kids [${shots.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  shots.forEach(({ jpeg, width, height }, i) => {
    const n = 3 + i * 3, [short, long] = PAPER[paper];
    const [w, h] = width > height ? [long, short] : [short, long];
    // As big as it fits, in the middle of the paper.
    const k = Math.min(w / width, h / height), pw = width * k, ph = height * k;
    const draw = `q ${pw.toFixed(2)} 0 0 ${ph.toFixed(2)} ${((w - pw) / 2).toFixed(2)} ${((h - ph) / 2).toFixed(2)} cm /P Do Q`;
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /P ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    obj(n + 1, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
    obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream\n`, jpeg, '\nendstream');
  });
  const table = at, count = 3 + shots.length * 3;
  add(`xref\n0 ${count}\n0000000000 65535 f \n`, ...starts.slice(1).map(s => `${String(s).padStart(10, '0')} 00000 n \n`));
  add(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}

/** A file name every phone accepts, in any language. */
export const fileName = (title: string) => `${title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Planner page'}.pdf`;

/** For the phone's own code, which takes files as text. */
export const toBase64 = (file: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1]);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

/** In a browser. */
export function download(file: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
