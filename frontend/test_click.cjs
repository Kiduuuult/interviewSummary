const puppeteer = require('puppeteer-core');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  try {
    const browser = await puppeteer.launch({
      executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      headless: "new"
    });
    const page = await browser.newPage();
    page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message));
    
    await page.goto('http://localhost:5174', { waitUntil: 'networkidle0' });
    await wait(2000);
    
    console.log('Clicking application 3...');
    await page.evaluate(() => {
      const items = document.querySelectorAll('aside div.flex-1 > div');
      if (items.length > 0) items[0].click();
    });
    
    await wait(3000);
    console.log('Test completed.');
    await browser.close();
  } catch (err) {
    console.error('Script Error:', err);
  }
})();
