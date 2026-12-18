// 問題データ（questions.js）から印刷用の問題集HTMLを生成する。
// 使い方:
//   node tools/build-guide.js                      … AI資格版（既定）
//   node tools/build-guide.js <データ.js> <出力先> <商品名>
// 出力: <出力先>/study-guide-full.html（全問版）
//       <出力先>/study-guide-free-sample.html（無料試し読み版：先頭5問）
// ブラウザで開いて「印刷 → PDFに保存」すればPDFになります。

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const args = process.argv.slice(2);
const dataFile = args[0] ? path.resolve(args[0]) : path.join(root, "questions.js");
const outDirArg = args[1] ? path.resolve(args[1]) : path.join(root, "business", "out");
const productName = args[2] || "AI資格 一問一答";
const src = fs.readFileSync(dataFile, "utf8");
const questions = vm.runInContext(src + "\n;QUESTIONS", vm.createContext({}));

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const LABELS = ["ア", "イ", "ウ", "エ", "オ"];

function build(list, { title, subtitle }) {
  const byCat = new Map();
  for (const q of list) {
    if (!byCat.has(q.category)) byCat.set(q.category, []);
    byCat.get(q.category).push(q);
  }

  let body = "";
  let n = 0;
  for (const [cat, qs] of byCat) {
    body += `<h2>${esc(cat)}</h2>\n`;
    for (const q of qs) {
      n += 1;
      body += `<div class="q"><p class="qt" style="white-space:pre-line"><span class="no">問${n}.</span> ${esc(q.q)}</p><ol class="ch">`;
      q.choices.forEach((c, i) => {
        body += `<li>${LABELS[i] || i + 1}. ${esc(c)}</li>`;
      });
      body += `</ol></div>\n`;
    }
  }

  let answers = "";
  let m = 0;
  for (const q of list) {
    m += 1;
    answers += `<li><b>${m}.</b> ${LABELS[q.answer]}　${esc(q.explain)}</li>\n`;
  }

  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<title>${esc(title)}</title>
<style>
  body { font-family: "Hiragino Sans", "Yu Gothic", "Noto Sans JP", sans-serif; color: #111; max-width: 780px; margin: 24px auto; padding: 0 16px; line-height: 1.7; }
  h1 { font-size: 24px; margin-bottom: 4px; }
  .sub { color: #555; margin-top: 0; }
  h2 { border-bottom: 2px solid #333; padding-bottom: 4px; margin-top: 32px; font-size: 18px; }
  .q { margin: 14px 0; break-inside: avoid; }
  .qt { margin: 0 0 4px; font-weight: 600; }
  .no { color: #1a56db; }
  ol.ch { list-style: none; padding-left: 1.6em; margin: 0; }
  ol.ch li { margin: 2px 0; }
  .ans ol { padding-left: 1.4em; }
  .ans li { margin: 6px 0; }
  @media print { h2 { page-break-after: avoid; } .ans { page-break-before: always; } }
</style>
</head>
<body>
<h1>${esc(title)}</h1>
<p class="sub">${esc(subtitle)}</p>
${body}
<section class="ans">
<h2>解答と解説</h2>
<ol>
${answers}
</ol>
</section>
</body>
</html>
`;
}

const outDir = outDirArg;
fs.mkdirSync(outDir, { recursive: true });

fs.writeFileSync(
  path.join(outDir, "study-guide-full.html"),
  build(questions, {
    title: `${productName} 完全版`,
    subtitle: `全${questions.length}問・解説付き`,
  })
);

const sample = questions.slice(0, 5);
fs.writeFileSync(
  path.join(outDir, "study-guide-free-sample.html"),
  build(sample, {
    title: `${productName} 無料試し読み`,
    subtitle: `全${questions.length}問中の5問。完全版は商品ページからどうぞ。`,
  })
);

console.log(`questions: ${questions.length}, full + sample written to ${outDir}`);
