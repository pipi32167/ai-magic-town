const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');

const LOG_FILE = '/tmp/stress_test_log.txt';
const SCREENSHOT_DIR = '/tmp/stress_screenshots';
const TARGET_URL = 'http://localhost:25762';
const TOTAL_MINUTES = 60;

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  fs.appendFileSync(LOG_FILE, line);
  console.log(line.trim());
}

async function checkServerHealth() {
  return new Promise((resolve) => {
    http.get(TARGET_URL, (res) => {
      resolve(res.statusCode === 200 ? 'OK' : `HTTP ${res.statusCode}`);
    }).on('error', (err) => {
      resolve(`ERR: ${err.message}`);
    });
  });
}

async function checkPlanApi() {
  return new Promise((resolve) => {
    const data = JSON.stringify({
      self: { id: 'test', name: 'Test', x: 50, y: 50, personality: '好奇的，喜欢研究学问。说话温和。', goal: '找到一本失传已久的炼金术古籍。', house: '拉文克劳', stats: { hp: 50, maxHp: 50, mp: 20, maxMp: 20, int: 8, str: 5, vit: 6 }, speed: 1.5, spritesheetData: { textureUrl: '', frameWidth: 32, frameHeight: 32, animations: { down: [], left: [], right: [], up: [] } }, path: [], currentAction: null, actionTimer: 0, memories: [], mood: '平静', lastPlanTime: 0, isChatting: false, chatPartnerId: null, chatContent: '', chatExpiry: 0, level: { level: 1, exp: 0, expToNext: 100 }, skills: { learned: [], cooldowns: {} }, equipment: { weapon: null, armor: null, accessory: null }, inventory: { gold: 50, items: [] }, lifeSkills: { gathering: 1, crafting: 1, alchemy: 1 } },
      zones: [{ id: 'z1', name: 'Test', x: 0, y: 0, w: 10, h: 10, color: 0 }],
      others: [],
      recentMemories: [],
      monsters: [],
      resources: []
    });
    const req = http.request({
      hostname: 'localhost',
      port: 25762,
      path: '/api/plan',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
    }, (res) => {
      resolve(res.statusCode === 200 ? 'OK' : `HTTP ${res.statusCode}`);
    });
    req.on('error', (err) => resolve(`ERR: ${err.message}`));
    req.write(data);
    req.end();
  });
}

(async () => {
  fs.writeFileSync(LOG_FILE, '=== Stress Test Started ===\n');
  if (!fs.existsSync(SCREENSHOT_DIR)) fs.mkdirSync(SCREENSHOT_DIR);

  log('Launching browser...');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

  // Collect console errors
  const consoleErrors = [];
  page.on('pageerror', err => consoleErrors.push(err.toString()));
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  log('Navigating to game...');
  await page.goto(TARGET_URL);
  await page.waitForTimeout(2000);

  log('Starting new session...');
  await page.click('button:has-text("开始新旅程")');
  await page.waitForTimeout(5000);

  log('Setting 10x speed...');
  await page.selectOption('select', '10');
  await page.waitForTimeout(1000);

  log('Entering monitor loop for 60 minutes');

  for (let minute = 1; minute <= TOTAL_MINUTES; minute++) {
    await page.waitForTimeout(60000);

    const timestamp = Date.now();
    const screenshotPath = `${SCREENSHOT_DIR}/min_${minute}_${timestamp}.png`;
    await page.screenshot({ path: screenshotPath });

    const serverHealth = await checkServerHealth();
    const planHealth = await checkPlanApi();

    // Check for React error overlay
    const hasErrorOverlay = await page.locator('text=Runtime TypeError').count() > 0;

    // Check agent count
    const agentCount = await page.locator('button.text-left').count();

    const errors = consoleErrors.splice(0, consoleErrors.length);

    const status = hasErrorOverlay ? 'ERROR_OVERLAY' : (serverHealth !== 'OK' || planHealth !== 'OK') ? 'SERVER_ISSUE' : errors.length > 0 ? 'CONSOLE_ERRORS' : 'OK';

    log(`Minute ${minute}: status=${status} server=${serverHealth} plan=${planHealth} agents=${agentCount} consoleErrors=${errors.length} screenshot=${screenshotPath}`);

    if (errors.length > 0) {
      for (const e of errors.slice(0, 3)) {
        log(`  CONSOLE_ERR: ${e.substring(0, 200)}`);
      }
    }
  }

  log('Closing browser...');
  await browser.close();
  log('=== Stress Test Complete ===');
})();
