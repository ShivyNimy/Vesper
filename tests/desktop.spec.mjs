import { test, expect } from '@playwright/test';

const destination = 'https://www.google.com/chrome/';
async function stubDestination(context) {
  // The sandbox cannot reach Google. Verify the navigation, not Google's uptime.
  await context.route('https://www.google.com/**', route => route.fulfill({
    contentType: 'text/html', body: '<h1>External destination reached</h1>',
  }));
}
async function expectBrowserTab(page, click) {
  const tabPromise = page.waitForEvent('popup');
  await click();
  const tab = await tabPromise;
  await expect(tab).toHaveURL(destination);
  await expect(tab.getByRole('heading')).toHaveText('External destination reached');
  expect(await tab.evaluate(() => window.opener === null)).toBe(true);
  await tab.close();
}

test('Dock and Launchpad launch real tabs, not fake browser windows', async ({ page, context }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await stubDestination(context);
  await page.goto('/desktop');
  await expectBrowserTab(page, () => page.getByRole('link', {name:'Chromium', exact:true}).click());
  await page.getByRole('button', {name:'Apps', exact:true}).click();
  await expectBrowserTab(page, () => page.getByRole('dialog', {name:'Apps'}).getByRole('link', {name:'Chromium', exact:true}).click());
  await expect(page.getByText('Chromium — browser launcher')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('blocked popup gets a persistent copyable fallback', async ({page}) => {
  await page.addInitScript(() => { window.open = () => null; });
  await page.goto('/desktop');
  await page.getByRole('link', {name:'Chromium', exact:true}).click();
  await expect(page.getByRole('alert', {name:'Browser link blocked'})).toBeVisible();
  await expect(page.getByLabel('Chrome website address')).toHaveValue(destination);
  await page.getByLabel('Dismiss browser warning').click();
  await expect(page.getByRole('alert', {name:'Browser link blocked'})).toHaveCount(0);
});

test('real restricted iframe denies popup and shows fallback', async ({page}) => {
  await page.goto('/');
  await page.setContent('<iframe title="Restricted preview" sandbox="allow-scripts allow-same-origin" src="/desktop" style="width:1200px;height:850px"></iframe>');
  const frame = page.frameLocator('iframe');
  await frame.getByRole('link', {name:'Chromium', exact:true}).click();
  await expect(frame.getByRole('alert', {name:'Browser link blocked'})).toBeVisible();
});

test('preview iframe with popups enabled opens external tab', async ({page, context}) => {
  await stubDestination(context);
  await page.goto('/');
  await page.setContent('<iframe title="Preview" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" src="/desktop" style="width:1200px;height:850px"></iframe>');
  await expectBrowserTab(page, () => page.frameLocator('iframe').getByRole('link', {name:'Chromium', exact:true}).click());
});

test('legacy Chrome migrates and mobile icon remains clickable', async ({page, context}) => {
  await stubDestination(context);
  await page.setViewportSize({width:390, height:844});
  await page.addInitScript(() => {
    localStorage.setItem('vesper_installed_apps_v3', JSON.stringify(['chrome', 'discord']));
  });
  await page.goto('/desktop');
  await expectBrowserTab(page, () => page.getByRole('link', {name:'Chromium', exact:true}).click());
});

test('core system apps and routes load without runtime errors', async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const path of ['/', '/download', '/desktop']) {
    expect((await page.goto(path)).status()).toBe(200);
  }
  for (const name of ['Vesper Store', 'Files', 'Terminal', 'Settings']) {
    await page.getByRole('button', {name, exact:true}).first().click();
    await page.waitForTimeout(150);
  }
  expect(errors).toEqual([]);
});


test('saved home-screen browser shortcut opens on one click', async ({page, context}) => {
  await stubDestination(context);
  await page.addInitScript(() => {
    localStorage.setItem('vesper_desktop_settings_v2', JSON.stringify({showDesktopIcons:true, desktopItems:['app:chrome']}));
  });
  await page.goto('/desktop');
  await expectBrowserTab(page, () => page.getByTitle('Chromium (click to open)', {exact:true}).click());
});

test('Spotlight keyboard launch opens the browser', async ({page, context}) => {
  await stubDestination(context);
  await page.goto('/desktop');
  await expect(page.getByRole('link', {name:'Chromium', exact:true})).toBeVisible();
  await page.keyboard.press('Control+k');
  const search = page.getByPlaceholder('Search apps, Vesper Store, files, or math...');
  await search.fill('Chromium');
  await expectBrowserTab(page, () => search.press('Enter'));
});

test('Store Open action uses the same browser handoff', async ({page, context}) => {
  await stubDestination(context);
  await page.goto('/desktop');
  await page.getByRole('button', {name:'Vesper Store', exact:true}).click();
  await page.getByPlaceholder(/Filter .* Linux apps/).fill('Chromium');
  await expectBrowserTab(page, () => page.getByRole('button', {name:'Open', exact:true}).first().click());
});


test('Store offers only curated Linux downloads, not simulated installation', async ({page}) => {
  await page.goto('/desktop');
  await page.getByRole('button', {name:'Vesper Store', exact:true}).click();
  await page.getByLabel('Search Linux apps').fill('Blender');
  await expect(page.getByRole('link', {name:'Download Blender 4.3 for Linux'})).toHaveAttribute('href', 'https://flathub.org/apps/org.blender.Blender');
  await expect(page.getByRole('button', {name:'Install', exact:true})).toHaveCount(0);
  await page.getByLabel('Search Linux apps').fill('Photoshop');
  await expect(page.getByRole('status')).toHaveText(/No Linux apps match/);
});
