import { expect, test } from '@playwright/test';

const read = (page, expr) => page.evaluate(`(() => { const g = window.__viceHeist; return ${expr}; })()`);
/** Leaves the menu and clicks through the chapter's scene. */
async function startDrive(page, pick) {
  await page.locator('[data-act=play], [data-act=next]').first().click();
  await page.locator('[data-act=skip]').click();
  if (pick) await page.locator(`[data-act="pick:${pick}"]`).click();
  await expect.poll(() => read(page, 'g.state')).toBe('playing');
}
let errors;
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

test('keyboard drives the car in 3D, and pause freezes it', async ({ page }) => {
  await page.goto('/?seed=5');
  await expect(page.locator('h1')).toBeVisible();
  expect(await read(page, 'g.is3d')).toBe(true);
  await startDrive(page);
  const x = await read(page, 'g.sim.player.x');
  await page.keyboard.down('KeyW');
  await expect.poll(() => read(page, 'Math.abs(g.sim.player.x) + Math.abs(g.sim.player.y)')).toBeGreaterThan(x + 100);
  await page.keyboard.up('KeyW');
  await page.keyboard.press('Escape');
  const t = await read(page, 'g.sim.time');
  await page.waitForTimeout(400);
  expect(await read(page, 'g.sim.time')).toBe(t);
  await page.locator('[data-act=resume]').click();
  await expect.poll(() => read(page, 'g.sim.time')).toBeGreaterThan(t);
});

test('losing focus pauses and releases held keys', async ({ page }) => {
  await page.goto('/?seed=5&view=2d');
  await startDrive(page);
  await page.keyboard.down('KeyD');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  expect(await read(page, 'g.state')).toBe('paused');
  await page.locator('[data-act=resume]').click();
  await page.waitForTimeout(400);
  expect(await read(page, 'g.sim.player.steer')).toBe(0);
});

test('2D view and Arabic both work', async ({ page }) => {
  await page.goto('/?view=2d');
  expect(await read(page, 'g.is3d')).toBe(false);
  await page.keyboard.press('Digit0');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('h1')).toContainText('سطو');
});

test('clearing a district opens the shop and the next map', async ({ page }) => {
  await page.goto('/?seed=5&view=2d');
  await startDrive(page);
  // Put the player on the last step of the level; the rest runs for real.
  await page.evaluate(() => {
    const { sim } = window.__viceHeist;
    const exit = sim.world.nodes[sim.world.exitNode];
    sim.cash = sim.world.district.target;
    sim.exitOpen = true;
    sim.loot = null;
    sim.player.x = exit.x;
    sim.player.y = exit.y;
  });
  await page.locator('[data-act="buy:speed"]').click();
  expect(await read(page, 'g.campaign.data.upgrades.speed')).toBe(1);
  await startDrive(page, 'war');
  expect(await read(page, 'g.sim.world.district.id')).toBe('docks');
  await page.reload();
  await expect(page.locator('[data-act=play]')).toContainText('Docks');
});

for (const view of ['3d', '2d']) test(`the police chapter plays in ${view} and the story goes on`, async ({ page }) => {
  await page.goto(`/?seed=5&view=${view}&chapter=echo`);
  await startDrive(page);
  expect(await read(page, 'g.sim.mode')).toBe('hunt');
  await expect(page.locator('#hp-label')).toHaveText('Echo armour');
  await page.keyboard.down('KeyW');
  await expect.poll(() => read(page, 'Math.hypot(g.sim.player.vx, g.sim.player.vy)')).toBeGreaterThan(100);
  await page.keyboard.up('KeyW');
  await page.evaluate(() => { window.__viceHeist.sim.left = 0.1; }); // run the clock out
  await expect(page.locator('h1')).toHaveText('Echo got away');
  await page.locator('[data-act=retry]').click();
  await expect.poll(() => read(page, 'g.state')).toBe('playing');
  // A real crash finishes an almost beaten Echo.
  await page.evaluate(() => {
    const { sim: { echo, player } } = window.__viceHeist;
    echo.hp = 1; echo.safe = 0;
    Object.assign(player, { x: echo.x - 30, y: echo.y, vx: 600, vy: 0, angle: 0 });
  });
  await expect(page.locator('h1')).toHaveText('Echo stopped');
  await startDrive(page);
  expect(await read(page, 'g.sim.world.district.id')).toBe('causeway');
  await expect(page.locator('#hp-label')).toHaveText('Armour');
  expect(await page.evaluate(() => localStorage.length)).toBe(0); // the test link never touches the save
});

test('a phone can play the story and drive by touch', async ({ browser }) => {
  for (const viewport of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/?seed=5&view=2d');
    await page.locator('[data-act=play]').tap();
    await expect(page.locator('.said')).toBeVisible();
    await page.locator('[data-act=next]').tap();
    await page.locator('[data-act=skip]').tap();
    await expect.poll(() => read(page, 'Math.hypot(g.sim.player.vx, g.sim.player.vy)')).toBeGreaterThan(100);
    const clear = await page.evaluate(() => {
      const call = document.getElementById('call');
      call.hidden = false;
      const a = call.getBoundingClientRect();
      return [...document.querySelectorAll('#touch button')].every((b) => { const r = b.getBoundingClientRect(); return r.right <= a.left || r.left >= a.right || r.top >= a.bottom || r.bottom <= a.top; });
    });
    expect(clear).toBe(true); // character calls never cover a button
    for (const b of await page.locator('#touch button').all()) await expect(b).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.close();
  }
});
