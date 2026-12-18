// Renders resume.html and cv.html to A4 PDFs. Run: npm install && npm run build
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  for (const name of ['resume', 'cv']) {
    const page = await browser.newPage();
    await page.goto('file://' + path.join(__dirname, name + '.html'));
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: path.join(__dirname, name + '.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  }
  await browser.close();
})();
