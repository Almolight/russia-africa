import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { pptxToHtml } from "@briank-dev/pptx2html-turbo";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pptxPath =
  process.argv[2] ||
  "d:/Projects/Россия - Африка/Готовы/Алжир/Алжир_слайд.pptx";
const outDir =
  process.argv[3] ||
  "d:/Projects/Россия - Африка/Готовы/Алжир/html_turbo";

mkdirSync(outDir, { recursive: true });
const bytes = readFileSync(pptxPath);
console.log("bytes", bytes.length);

const wasmPath = join(
  __dirname,
  "node_modules/@briank-dev/pptx2html-turbo/pptx2html_wasm_bg.wasm"
);
const wasmBytes = readFileSync(wasmPath);

const html = await pptxToHtml(bytes, wasmBytes);
writeFileSync(join(outDir, "index.html"), html, "utf8");
console.log("wrote", join(outDir, "index.html"), html.length);
