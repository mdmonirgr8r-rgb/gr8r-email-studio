/** Draws the pictures behind the Icon and Video thumbnail blocks. Run: npx tsx scripts/build-email-marks.ts */
import { readFileSync, writeFileSync } from 'node:fs';
import { GLYPH_MAP, renderIcon } from '@gr8rstudio/core';
import { playwright } from '../tests/e2e/helpers';
const b = await playwright().chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 675 } });
for (const [n, c] of [['dark', '#191919'], ['light', '#ffffff']]) { await p.setContent(`<body style="margin:0;background:transparent"><div id="x" style="width:192px;height:192px">${renderIcon(GLYPH_MAP.get('circle-check')!, { style: 'line', size: 192, color: c, uid: n, stroke: 1.5 })}</div>`); writeFileSync(`public/email/art/icon-check-${n}.png`, await p.locator('#x').screenshot({ omitBackground: true })); }
const waves = readFileSync('public/email/art/waves.jpg').toString('base64'); await p.setContent(`<body style="margin:0;width:1200px;height:675px;background:center/cover url(data:image/jpeg;base64,${waves})"><svg width="1200" height="675" style="display:block"><circle cx="600" cy="337" r="62" fill="#fff" fill-opacity=".95"/><circle cx="600" cy="337" r="62" fill="none" stroke="#000" stroke-opacity=".12"/><path d="M582 306v62l52-31z" fill="#191919"/></svg>`); writeFileSync('public/email/art/video.jpg', await p.screenshot({ type: 'jpeg', quality: 84 })); await b.close();
