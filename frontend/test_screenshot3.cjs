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
    
    page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message));
    
    await page.goto('http://localhost:5174', { waitUntil: 'networkidle0' });
    await wait(2000);
    
    await page.evaluate(() => {
      const texts = Array.from(document.querySelectorAll('aside div')).filter(d => d.textContent.includes('字节跳动'));
      if (texts.length > 0) {
        // find the closest parent that has rounded-xl (which is the clickable card)
        let card = texts[0].closest('.rounded-xl');
        if (card) {
            console.log("Clicking card!");
            card.click();
        }
      }
    });
    
    await wait(3000);
    await page.screenshot({ path: 'screenshot2.png' });
    console.log('Screenshot saved to screenshot2.png');
    
    await browser.close();
  } catch (err) {
    console.error('Script Error:', err);
  }
})();
