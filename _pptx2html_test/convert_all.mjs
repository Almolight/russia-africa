import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { pptxToHtml } from "@briank-dev/pptx2html-turbo";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pptxPath =
  "c:/Users/freed/Downloads/Telegram Desktop/Россия_Африка_карточки_19_стран_ПСР_рус.pptx";
const outDir = "d:/Projects/Россия - Африка/_deck_analysis/html_turbo";
mkdirSync(outDir, { recursive: true });

const wasmBytes = readFileSync(
  join(__dirname, "node_modules/@briank-dev/pptx2html-turbo/pptx2html_wasm_bg.wasm")
);
const bytes = readFileSync(pptxPath);
console.log("converting", bytes.length);
const html = await pptxToHtml(bytes, wasmBytes);
writeFileSync(join(outDir, "all.html"), html, "utf8");
console.log("wrote", html.length);
