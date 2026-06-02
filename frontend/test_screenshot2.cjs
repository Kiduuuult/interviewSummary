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
    
    await page.goto('http://localhost:5174', { waitUntil: 'networkidle0' });
    await wait(2000);
    
    await page.evaluate(() => {
      console.log("Looking for application cards...");
      const items = document.querySelectorAll('div[onClick]');
      console.log("Found clickables: " + items.length);
      const cards = Array.from(items).filter(el => el.textContent.includes('字节跳动'));
      if (cards.length > 0) {
        console.log("Clicking first card!");
        cards[0].click();
      } else {
        console.log("No card found!");
      }
    });
    
    await wait(3000);
    await browser.close();
  } catch (err) {
    console.error('Script Error:', err);
  }
})();
