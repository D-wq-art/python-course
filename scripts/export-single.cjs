const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist-single');
const distHtmlPath = path.join(distDir, 'index.html');

// Собираем отдельную сборку одним бандлом (без code-splitting), чтобы встроить её в один HTML.
execFileSync(process.execPath, [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build'], {
  cwd: root,
  env: { ...process.env, SINGLE_FILE: '1' },
  stdio: 'inherit',
});

if (!fs.existsSync(distHtmlPath)) {
  console.error('dist-single/index.html not found. Single-file build failed.');
  process.exit(1);
}

let html = fs.readFileSync(distHtmlPath, 'utf8');

const scriptTagPattern = /<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/i;
const styleTagPattern = /<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/i;

const scriptMatch = html.match(scriptTagPattern);
const styleMatch = html.match(styleTagPattern);

if (!scriptMatch) {
  console.error('Could not find the bundled script tag in dist-single/index.html');
  process.exit(1);
}

const readAsset = (url) => {
  const relative = url.replace(/^\/+/, '');
  const assetPath = path.join(distDir, relative);
  if (!fs.existsSync(assetPath)) {
    console.error(`Asset not found: ${assetPath}`);
    process.exit(1);
  }
  return fs.readFileSync(assetPath, 'utf8');
};

const js = readAsset(scriptMatch[1]).replace(/\r\n?/g, '\n').replace(/<\/script/gi, '<\\/script');
const scriptBody = `\n${js}\n`;
html = html.replace(scriptTagPattern, () => `<script type="module">${scriptBody}</script>`);

if (styleMatch) {
  const css = readAsset(styleMatch[1]).replace(/\r\n?/g, '\n').replace(/<\/style/gi, '<\\/style');
  html = html.replace(styleTagPattern, () => `<style>\n${css}\n</style>`);
}

// Однофайловая версия не должна запрашивать внешние иконки и манифест:
// вместо них встраиваем SVG-иконку как data URI (её разрешает img-src data:).
const iconSvgPath = path.join(root, 'public', 'icon.svg');
const iconSvg = fs.existsSync(iconSvgPath) ? fs.readFileSync(iconSvgPath, 'utf8') : '';
html = html
  .replace(/^\s*<link\b[^>]*\brel="manifest"[^>]*>\r?\n?/gim, '')
  .replace(/^\s*<link\b[^>]*\brel="(?:icon|apple-touch-icon)"[^>]*>\r?\n?/gim, '');
if (iconSvg) {
  const iconDataUri = `data:image/svg+xml;base64,${Buffer.from(iconSvg, 'utf8').toString('base64')}`;
  html = html.replace(
    /^(\s*)<link\b[^>]*\brel="preconnect"[^>]*>/im,
    `$1<link rel="icon" type="image/svg+xml" href="${iconDataUri}" />\n$1<link rel="preconnect"`,
  );
}

const sha256 = (text) => crypto.createHash('sha256').update(text, 'utf8').digest('base64');
// Пути Pyodide синхронны с PYODIDE_VERSION и CDNS в src/lib/pythonRunner.ts.
const pyodideSources = 'https://cdn.jsdelivr.net/pyodide/v0.28.0/full/ https://unpkg.com/pyodide@0.28.0/full/';
const csp = [
  "default-src 'none'",
  `script-src 'sha256-${sha256(scriptBody)}' 'wasm-unsafe-eval' ${pyodideSources}`,
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src data:",
  `connect-src ${pyodideSources}`,
  "worker-src blob:",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ');

const charsetTag = '<meta charset="UTF-8" />';
if (!html.includes(charsetTag)) {
  console.error('Could not find the charset meta tag in dist-single/index.html');
  process.exit(1);
}
html = html.replace(charsetTag, `${charsetTag}\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`);

const outDir = path.join(root, 'PROB');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
fs.writeFileSync(path.join(root, 'PROB.html'), html, 'utf8');

console.log(`Single-file build written to PROB/index.html and PROB.html (${(Buffer.byteLength(html) / 1024).toFixed(1)} kB)`);
