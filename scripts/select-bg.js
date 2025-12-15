#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const IMAGES_DIR = path.join(process.cwd(), 'uploads', 'images');
const STYLE_FILE = path.join(process.cwd(), 'style.css');

function pickLargestImage() {
  if (!fs.existsSync(IMAGES_DIR)) throw new Error('No uploads/images directory');
  const files = fs.readdirSync(IMAGES_DIR).filter(f => /\.(jpe?g|png|webp|avif|gif)$/i.test(f));
  if (files.length === 0) throw new Error('No images found in uploads/images');
  let best = null;
  for (const f of files) {
    const s = fs.statSync(path.join(IMAGES_DIR, f)).size;
    if (!best || s > best.size) best = { file: f, size: s };
  }
  return best.file;
}

function updateCssBackground(file) {
  if (!fs.existsSync(STYLE_FILE)) throw new Error('style.css not found');
  const css = fs.readFileSync(STYLE_FILE, 'utf8');
  const updated = css.replace(/url\(["']?\/uploads\/images\/[^)"']+["']?\)/, `url("/uploads/images/${file}")`);
  fs.writeFileSync(STYLE_FILE + '.tmp', updated);
  fs.renameSync(STYLE_FILE + '.tmp', STYLE_FILE);
  console.log('Updated style.css to use', file);
}

try {
  const file = pickLargestImage();
  updateCssBackground(file);
  process.exit(0);
} catch (err) {
  console.error('Error:', err.message);
  process.exit(2);
}
