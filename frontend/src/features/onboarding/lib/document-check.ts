/* Quick checks in the browser before a document is uploaded:
   the file must really be the type its name says, the same file cannot be reused across steps,
   and photos or scans must look like a document (mostly plain light paper with sharp text-like edges).
   The server checks the file type again; this only gives a faster, clearer message. */

const DOC_NAME: Record<string, string> = {
  inst: 'an ID card, bonafide letter or certificate',
  co1: 'a registration document',
  fl2: 'a registration document',
  w1: 'a payslip, receipt or employment letter',
  w3: 'a resume or certificate',
  i3: 'a resume',
};

const SIGNATURES: Record<string, number[]> = {
  pdf: [0x25, 0x50, 0x44, 0x46],
  png: [0x89, 0x50, 0x4e, 0x47],
  jpg: [0xff, 0xd8, 0xff],
  jpeg: [0xff, 0xd8, 0xff],
  doc: [0xd0, 0xcf, 0x11, 0xe0],
  docx: [0x50, 0x4b, 0x03, 0x04],
};

async function sniff(f: File): Promise<string> {
  const u = new Uint8Array(await f.slice(0, 16).arrayBuffer());
  const x = f.name.split('.').pop()!.toLowerCase();
  const sig = SIGNATURES[x];
  if (!sig || sig.every((v, i) => u[i] === v)) return '';
  return f.name + ' is not a real ' + (x === 'jpeg' ? 'JPG' : x.toUpperCase()) + ' file. It may be a renamed file. Upload the original document.';
}

interface Look {
  bad?: boolean;
  small?: boolean;
  w?: number;
  h?: number;
  paper?: number;
  edges?: number;
  col?: number;
}

function look(f: File): Promise<Look> {
  return new Promise((res) => {
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onerror = () => {
      URL.revokeObjectURL(url);
      res({ bad: true });
    };
    im.onload = () => {
      URL.revokeObjectURL(url);
      const w = im.naturalWidth;
      const h = im.naturalHeight;
      if (Math.min(w, h) < 300) return res({ small: true, w, h });
      const s = 320 / Math.max(w, h);
      const cw = Math.max(8, Math.round(w * s));
      const ch = Math.max(8, Math.round(h * s));
      const c = document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      const g = c.getContext('2d')!;
      g.drawImage(im, 0, 0, cw, ch);
      const d = g.getImageData(0, 0, cw, ch).data;
      const n = cw * ch;
      const L = new Float32Array(n);
      let paper = 0, edges = 0, a = 0, b = 0, a2 = 0, b2 = 0;
      for (let i = 0; i < n; i++) {
        const r = d[i * 4], gr = d[i * 4 + 1], bl = d[i * 4 + 2];
        const mx = Math.max(r, gr, bl), mn = Math.min(r, gr, bl);
        const l = (0.299 * r + 0.587 * gr + 0.114 * bl) / 255;
        const sat = mx ? (mx - mn) / mx : 0;
        L[i] = l;
        if (sat < 0.2 && l > 0.6) paper++;
        const rg = r - gr, yb = 0.5 * (r + gr) - bl;
        a += rg; b += yb; a2 += rg * rg; b2 += yb * yb;
      }
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw - 1; x++) if (Math.abs(L[y * cw + x] - L[y * cw + x + 1]) > 0.12) edges++;
      const ma = a / n, mb = b / n;
      res({ w, h, paper: paper / n, edges: edges / n, col: Math.sqrt(Math.max(0, a2 / n - ma * ma) + Math.max(0, b2 / n - mb * mb)) + 0.3 * Math.sqrt(ma * ma + mb * mb) });
    };
    im.src = url;
  });
}

function lookError(name: string, a: Look, k: string): string {
  if (a.bad) return name + ' could not be opened as an image. Upload a clear scan or photo.';
  if (a.small) return name + ' is too small to read (' + a.w + ' × ' + a.h + ' px). Upload a scan or photo at least 300 px on each side.';
  if (a.paper! > 0.9 && a.edges! < 0.01) return name + ' looks blank. Upload a clear scan or photo of the document itself.';
  // calibrated on sample scans, phone photos of documents, ID cards, scenery, selfies and app screenshots
  const doc = (a.paper! >= 0.3 && a.edges! >= 0.025) || (a.col! < 30 && a.edges! >= 0.03 && a.paper! >= 0.15);
  return doc ? '' : name + ' does not look like ' + (DOC_NAME[k] || 'a document') + '. Upload a clear scan or photo of the document on a plain background, with the text readable.';
}

/* Files already accepted in this session, so one file is not used for two steps. */
const seenFiles: Record<string, string> = {};
const fileId = (f: File) => f.name + '|' + f.size + '|' + f.lastModified;

/** Checks the files of step `k`. Returns an error message, or '' when they can be uploaded. */
export async function checkDocuments(k: string, files: File[]): Promise<string> {
  const seen: Record<string, boolean> = {};
  for (const f of files) {
    const id = fileId(f);
    if (seen[id]) return f.name + ' was added twice. Each document must be a different file.';
    seen[id] = true;
    if (seenFiles[id] && seenFiles[id] !== k) return f.name + ' was already uploaded for another step. Each step needs its own document.';
  }
  const lookAtImages = k !== 'f2'; // case studies are portfolio work, not documents: only the file type is checked
  try {
    for (const f of files) {
      const m = await sniff(f);
      if (m) return m;
      if (lookAtImages && /\.(jpe?g|png)$/i.test(f.name)) {
        const m2 = lookError(f.name, await look(f), k);
        if (m2) return m2;
      }
    }
  } catch {
    return 'We could not read that file. Try another copy.';
  }
  return '';
}

/** Remember the files once the server has accepted them. */
export function rememberDocuments(k: string, files: File[]) {
  files.forEach((f) => (seenFiles[fileId(f)] = k));
}
