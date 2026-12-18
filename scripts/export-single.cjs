const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const distHtmlPath = path.join(distDir, 'index.html');

if (!fs.existsSync(distHtmlPath)) {
  console.error('dist/index.html not found. Run "npm run build" first.');
  process.exit(1);
}

let html = fs.readFileSync(distHtmlPath, 'utf8');

const scriptTagPattern = /<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/i;
const styleTagPattern = /<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/i;

const scriptMatch = html.match(scriptTagPattern);
const styleMatch = html.match(styleTagPattern);

if (!scriptMatch) {
  console.error('Could not find the bundled script tag in dist/index.html');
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

const js = readAsset(scriptMatch[1]).replace(/<\/script/gi, '<\\/script');
html = html.replace(scriptTagPattern, () => `<script type="module">\n${js}\n</script>`);

if (styleMatch) {
  const css = readAsset(styleMatch[1]).replace(/<\/style/gi, '<\\/style');
  html = html.replace(styleTagPattern, () => `<style>\n${css}\n</style>`);
}

const outDir = path.join(root, 'PROB');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
fs.writeFileSync(path.join(root, 'PROB.html'), html, 'utf8');

console.log(`Single-file build written to PROB/index.html and PROB.html (${(Buffer.byteLength(html) / 1024).toFixed(1)} kB)`);
