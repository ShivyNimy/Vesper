import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync('src/data/storeCatalog.ts', 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022 } }).outputText;
const { STORE_CATALOG } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
assert.deepEqual(STORE_CATALOG.filter(a => a.defaultInstalled).map(a => a.slug), ['chromium']);
for (const slug of ['spotify', 'blender', 'vscode']) {
  assert.ok(STORE_CATALOG.some(a => a.slug === slug), `${slug} stays in the Store`);
}

// Exercise the actual state initializer with fresh, legacy, malformed and v3 data.
const desktop = readFileSync('src/components/os/VesperDesktop.tsx', 'utf8');
const initializer = desktop.split('useState<string[]>(() => {')[1].split('\n  });')[0];
const initializerJs = ts.transpileModule(`function load() {${initializer}\n}`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
const load = new Function('localStorage', 'STORAGE_INSTALLED', 'STORE_CATALOG', 'getAppBySlug', `${initializerJs}; return load();`);
function restored(values) {
  return load({getItem: key => values[key] ?? null}, 'vesper_installed_apps_v3', STORE_CATALOG, slug => STORE_CATALOG.find(a => a.slug === slug));
}
assert.deepEqual(restored({}), ['chromium']);
assert.deepEqual(restored({vesper_installed_apps_v2: '["spotify","whatsapp","vscode","discord"]'}), ['chromium', 'discord']);
assert.deepEqual(restored({vesper_installed_apps_v3: '["spotify","whatsapp"]'}), ['spotify']);
assert.deepEqual(restored({vesper_installed_apps_v3: '[]'}), []);
assert.deepEqual(restored({vesper_installed_apps_v3: '{broken'}), ['chromium']);
assert.deepEqual(restored({vesper_installed_apps_v3: '[42,"unknown","chrome"]'}), ['chromium']);
const browsers = readFileSync('src/components/os/apps/workspaces/BrowserAndDev.tsx', 'utf8').split('/* ══════════════════════ 2.')[0];
assert.ok(!browsers.includes('<iframe'));
assert.ok(browsers.includes('https://www.google.com/search'));
assert.ok(!desktop.includes("window.open('https://www.google.com/'"));
assert.ok(browsers.includes('target="_top"'));
assert.ok(browsers.includes('browser launcher'));
const runner = readFileSync('src/components/os/apps/InstalledAppRunner.tsx', 'utf8');
assert.ok(runner.includes("if (app.category === 'Browsers') return <BrowserWorkspace"));
console.log('Default apps, migration, reinstall persistence and external browser checks passed.');

assert.deepEqual(restored({vesper_installed_apps_v3: '["chrome","chromium","discord"]'}), ['chromium', 'discord']);
assert.ok(!STORE_CATALOG.some(a => a.slug === 'chrome'));
const nativeCatalog = JSON.parse(readFileSync('os-builder/vesper-store/catalog.json', 'utf8'));
assert.ok(nativeCatalog.some(a => a.slug === 'chromium' && a.install_ref === 'org.chromium.Chromium'));
assert.ok(!nativeCatalog.some(a => a.slug === 'chrome'));

// Exercise navigation success, blocked windows and exception handling.
const linkSource = readFileSync('src/components/os/browserLink.ts', 'utf8');
const linkJs = ts.transpileModule(linkSource, {compilerOptions: {module: ts.ModuleKind.ES2022}}).outputText;
const {openBrowserLink, BROWSER_URL} = await import(`data:text/javascript;base64,${Buffer.from(linkJs).toString('base64')}`);
let url;
const tab = {opener: {}, location: {replace: value => {url = value;}}};
globalThis.window = {open: () => tab};
assert.equal(openBrowserLink(), true);
assert.equal(tab.opener, null);
assert.equal(url, BROWSER_URL);
globalThis.window = {open: () => null};
assert.equal(openBrowserLink(), false);
globalThis.window = {open: () => {throw new Error('Sandbox denied');}};
assert.equal(openBrowserLink(), false);
delete globalThis.window;
console.log('Browser handoff success, blocked popup and exception checks passed.');

const isoBuilder = readFileSync('os-builder/build-iso.sh', 'utf8');
assert.ok(!/^mkdir .*config\/bootloaders\/grub-pc/m.test(isoBuilder), 'Do not mask live-build default GRUB templates with an empty override directory');

assert.equal(STORE_CATALOG.length, 21);
assert.ok(STORE_CATALOG.every(a => a.layer === 'linux' && a.backend === 'flatpak' && a.downloadUrl === `https://flathub.org/apps/${a.id}`));
assert.deepEqual(STORE_CATALOG.map(a => a.slug).sort(), nativeCatalog.map(a => a.slug).sort());
for (const slug of ['whatsapp','photoshop','sober','steam','davinci','docker']) assert.ok(!STORE_CATALOG.some(a => a.slug === slug));
