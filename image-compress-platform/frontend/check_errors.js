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
  
  await page.goto('http://localhost:4200/', { waitUntil: 'networkidle2', timeout: 30000 });
  
  // Wait longer for Angular to bootstrap
  await new Promise(r => setTimeout(r, 8000));
  
  const result = await page.evaluate(() => {
    const appRoot = document.querySelector('app-root');
    const scripts = Array.from(document.querySelectorAll('script')).map(s => s.src);
    return {
      appRootInnerHTML: appRoot ? appRoot.innerHTML : 'NOT FOUND',
      appRootOuterHTML: appRoot ? appRoot.outerHTML.substring(0, 200) : 'NOT FOUND',
      bodyInnerHTML: document.body.innerHTML,
      title: document.title,
      hasNg: typeof window.ng !== 'undefined',
      scripts,
      url: window.location.href,
    };
  });
  
  console.log('=== RESULT ===');
  console.log(JSON.stringify(result, null, 2));
  console.log('=== ERRORS ===');
  errors.forEach(e => console.log(e));
  
  await browser.close();
})();
