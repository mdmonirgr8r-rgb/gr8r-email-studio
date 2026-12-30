/** Packs the Figma plugin for download.  npx tsx scripts/build-email-figma.ts */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { strToU8, zipSync } from 'fflate';
const dir = 'plugins/figma-email/', files = Object.fromEntries(['manifest.json', 'code.js', 'ui.html'].map((f) => [`gr8r-email-figma/${f}`, new Uint8Array(readFileSync(dir + f))])); files['gr8r-email-figma/README.txt'] = strToU8('Letterplate for Figma\n\n1. Unzip this folder.\n2. In the Figma desktop app open Plugins, Development, Import plugin from manifest.\n3. Choose manifest.json.\n4. Run Letterplate and drop the file you exported from Letterplate.\n\nInstall the fonts of your email first. When one is missing, the plugin uses Inter and tells you.\n');
mkdirSync('public/downloads', { recursive: true }); writeFileSync('public/downloads/gr8r-email-figma.zip', zipSync(files, { level: 9, mtime: '2026-01-01' })); console.log('packed');
