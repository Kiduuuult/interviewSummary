const puppeteer = require('puppeteer-core');
const wait = (ms) => new Promise(res => setTimeout(res, ms));

(async () => {
  try {
    const browser = await puppeteer.launch({
      executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      headless: "new"
    });
    const page = await browser.newPage();
    page.on('console', msg => console.log('BROWSER LOG:', msg.text()));
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message));
    
    // Add network listener
    page.on('requestfailed', request => {
      console.log('REQUEST FAILED:', request.url(), request.failure().errorText);
    });
    
    console.log('Navigating to page...');
    await page.goto('http://localhost:5174', { waitUntil: 'networkidle0' });
    await wait(2000);
    
    console.log('Clicking sidebar item...');
    await page.evaluate(() => {
      const apps = document.querySelectorAll('aside div.flex-1 > div');
      if (apps.length > 0) {
        // Log the exact element we are clicking
        console.log('Found element with classes:', apps[0].className);
        apps[0].click();
      }
    });
    
    await wait(2000);
    
    // Check if right panel changed
    const mainText = await page.evaluate(() => {
      const main = document.querySelector('main');
      return main ? main.innerText.substring(0, 50) : 'No main element';
    });
    console.log('MAIN PANEL TEXT AFTER CLICK:', mainText);
    
    await browser.close();
  } catch (err) {
    console.error('Script Error:', err);
  }
})();
