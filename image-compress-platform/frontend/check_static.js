const puppeteer = require('puppeteer-core');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error' || msg.type() === 'warn') {
      errors.push(`[${msg.type()}] ${msg.text()}`);
    }
  });
  page.on('pageerror', err => {
    errors.push('PAGE ERROR: ' + err.message);
  });
  
  await page.goto('http://localhost:4201/', { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, 5000));
  
  const result = await page.evaluate(() => {
    const appRoot = document.querySelector('app-root');
    return {
      appRootInnerHTML: appRoot ? appRoot.innerHTML : 'NOT FOUND',
      appRootOuterHTML: appRoot ? appRoot.outerHTML.substring(0, 300) : 'NOT FOUND',
      title: document.title,
      bodyInnerHTML: document.body.innerHTML,
    };
  });
  
  console.log('=== STATIC BUILD RESULT ===');
  console.log(JSON.stringify(result, null, 2));
  console.log('=== ERRORS ===');
  errors.forEach(e => console.log(e));
  
  await browser.close();
})();
