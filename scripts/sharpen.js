#!/usr/bin/env node
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function processFile(file) {
  const abs = path.resolve(process.cwd(), file);
  const imagesRoot = path.resolve(process.cwd(), 'uploads', 'images');
  if (!abs.startsWith(imagesRoot)) {
    throw new Error('Refusing to process files outside uploads/images');
  }
  if (!fs.existsSync(abs)) throw new Error('File not found: ' + abs);
  const tmp = abs + '.tmp';
  console.log('Processing', abs);
  const data = await sharp(abs)
    .sharpen()
    .toFormat('jpeg', { quality: 92 })
    .toBuffer();
  fs.writeFileSync(tmp, data);
  const before = fs.statSync(abs).size;
  fs.renameSync(tmp, abs);
  const after = fs.statSync(abs).size;
  console.log('Replaced file. size:', before, '->', after);
}

(async function(){
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error('Usage: node scripts/sharpen.js <path/to/uploads/images/file.jpg>');
    process.exit(1);
  }
  try {
    for (const f of args) await processFile(f);
    console.log('Done.');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err && err.message);
    process.exit(2);
  }
})();