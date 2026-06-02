const puppeteer = require('puppeteer-core');
const fs = require('fs');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  try {
    const browser = await puppeteer.launch({
      executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      headless: "new"
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });
    
    await page.goto('http://localhost:5174', { waitUntil: 'networkidle0' });
    await wait(2000);
    
    await page.evaluate(() => {
      const items = document.querySelectorAll('aside div.flex-1 > div');
      if (items.length > 2) items[0].click(); // click first item (App 3)
    });
    
    await wait(3000);
    await page.screenshot({ path: 'screenshot.png' });
    console.log('Screenshot saved to screenshot.png');
    
    await browser.close();
  } catch (err) {
    console.error('Script Error:', err);
  }
})();
