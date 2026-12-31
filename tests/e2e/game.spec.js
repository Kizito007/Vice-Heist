import { expect, test } from '@playwright/test';

const read = (page, expr) => page.evaluate(`(() => { const g = window.__viceHeist; return ${expr}; })()`);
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
  await page.locator('[data-act=play]').click();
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
  await page.locator('[data-act=play]').click();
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
  await page.locator('[data-act=play]').click();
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
  await page.locator('[data-act=next]').click();
  expect(await read(page, 'g.sim.world.district.id')).toBe('docks');
  await page.reload();
  await expect(page.locator('[data-act=play]')).toContainText('Docks');
});
