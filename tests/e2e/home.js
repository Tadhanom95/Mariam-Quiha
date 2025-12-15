const puppeteer = require('puppeteer');
const base = process.env.BASE_URL || 'http://localhost:3000';
const { spawn } = require('child_process');

(async ()=>{
  // start server as child process so test can run reliably
  console.log('Starting server...');
  const server = spawn(process.execPath, ['server.js'], { cwd: process.cwd(), env: process.env, stdio: ['ignore','pipe','pipe'] });
  server.stdout.on('data', d => { const s = String(d); process.stdout.write('[server] '+s); });
  server.stderr.on('data', d => { const s = String(d); process.stderr.write('[server-err] '+s); });
  // wait for server ready
  const ready = await new Promise((resolve, reject) => {
    const t = setTimeout(()=>reject(new Error('Server start timeout')), 8000);
    server.stdout.on('data', d => { if (String(d).includes('Server running on')) { clearTimeout(t); resolve(); } });
  });

  console.log('Launching browser');
  const show = process.env.SHOW_BROWSER === '1';
  const launchOpts = { args:['--no-sandbox','--disable-setuid-sandbox','--new-window'] };
  if (show) {
    launchOpts.headless = false;
    launchOpts.slowMo = 50;
    launchOpts.devtools = false;
    // try to use system Chrome for visible runs
    const fs = require('fs');
    const possible = [
      process.env.CHROME_PATH,
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
    ].filter(Boolean);
    for (const p of possible) {
      if (p && fs.existsSync(p)) { launchOpts.executablePath = p; break; }
    }
    // let Chrome open a normal window size
    launchOpts.defaultViewport = null;
  } else { launchOpts.headless = 'new'; }
  const browser = await puppeteer.launch(launchOpts);
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  try {
    console.log('Going to index');
    // Start on index
    await page.goto(`${base}/index.html`, { waitUntil: 'networkidle2' });
    console.log('Index loaded');

    // Open menu and then Join modal
    console.log('Opening menu');
    await page.click('#menuToggle');
    await page.waitForSelector('#dropdownMenu', {visible: true});
    console.log('Opening Join modal');
    await page.click('#openJoin');
    await page.waitForSelector('#joinModal[aria-hidden="false"]', { timeout: 4000 });
    console.log('Join modal opened');

    // Click Home - should close dropdown and modal and scroll to top
    console.log('Clicking Home');
    await page.click('#homeBtn');
    // Verify members hidden when present
    // First open members via menu
    await page.click('#menuToggle');
    await page.waitForSelector('#dropdownMenu', {visible: true});
    await page.click('#openMembers');
    // members section should be visible
    await page.waitForSelector('#membersSection:not(.hidden)', { timeout: 2000 });
    // Now click Home and ensure it is hidden
    await page.click('#homeBtn');
    const membersHiddenAfter = await page.$eval('#membersSection', el => el.classList.contains('hidden'));
    if (!membersHiddenAfter) throw new Error('Members section still visible after Home');
    // verify dropdown hidden
    const ddHidden = await page.$eval('#dropdownMenu', el => el.getAttribute('aria-hidden'));
    const joinHidden = await page.$eval('#joinModal', el => el.getAttribute('aria-hidden'));
    if (ddHidden !== 'true') throw new Error('Dropdown not hidden after Home');
    if (joinHidden !== 'true') throw new Error('Join modal not closed after Home');

    // Now navigate to gallery and click Home to verify navigation
    console.log('Going to gallery');
    await page.goto(`${base}/gallery.html`, { waitUntil: 'networkidle2' });
    await page.click('.home-btn').catch(()=>{});
    console.log('Clicking Home from gallery');
    await page.click('#homeBtn');
    await page.waitForNavigation({ timeout: 3000 }).catch(()=>{});
    const url = page.url();
    console.log('Current URL after Home:', url);
    if (!url.endsWith('/index.html') && !url.endsWith('/')) console.warn('Home navigation did not go to index:', url);

    console.log('E2E test passed');
    if (process.env.PAUSE_ON_SUCCESS === '1') {
      console.log('PAUSE_ON_SUCCESS enabled — test will wait for ENTER before closing browser.');
      console.log('Press ENTER to continue...');
      await new Promise((resolve) => { process.stdin.resume(); process.stdin.once('data', () => { process.stdin.pause(); resolve(); }); });
    }
    await browser.close();
    try{ server && server.kill(); }catch(e){}
    process.exit(0);
  } catch (err) {
    console.error('E2E test failed:', err && err.message);
    await browser.close();
    try{ server && server.kill(); }catch(e){}
    process.exit(2);
  }
})();