const puppeteer = require('puppeteer-core');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  try {
    const browser = await puppeteer.launch({
      executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      headless: "new"
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });
    
    page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message));
    
    await page.goto('http://localhost:5174', { waitUntil: 'networkidle0' });
    await wait(2000);
    
    await page.evaluate(() => {
      // Find the specific card using the exact class structure
      const cards = document.querySelectorAll('aside div.p-3.space-y-2 > div.cursor-pointer');
      if (cards.length > 0) {
        console.log(`Clicking card! Found ${cards.length} cards`);
        cards[0].click();
      } else {
        console.log('No cards found!');
      }
    });
    
    await wait(3000);
    await browser.close();
  } catch (err) {
    console.error('Script Error:', err);
  }
})();
