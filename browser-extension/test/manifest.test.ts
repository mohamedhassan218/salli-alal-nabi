/**
 * Salli Ala El-Nabi
 *
 * This little piece of software was born from a simple hope:
 * that amidst the noise, responsibilities, and endless distractions
 * of our daily lives, we never become too busy to remember the
 * Messenger of Allah, Muhammad ﷺ.
 *
 * It is easy to lose ourselves in the pursuit of our daily affairs,
 * to let hours pass without remembering what truly matters.
 * Perhaps a gentle voice, at an unexpected moment, can bring our
 * hearts back to something far more valuable than whatever occupies
 * our minds at that moment.
 *
 * This application exists for that one purpose:
 * to remind us to send prayers upon the Prophet ﷺ.
 *
 * No accounts, no complicated features, no distractions.
 * Just a simple reminder, a voice, and an opportunity to send
 * a prayer upon the one who taught us so much.
 *
 * May every reminder be a reason for someone to send a prayer,
 * every prayer be a source of reward, and this humble effort
 * be accepted by Allah and placed among the good deeds of everyone
 * who contributes to it or benefits from it.
 *
 * اللهم صل وسلم وبارك على نبينا محمد.
 *
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..');
const manifest = JSON.parse(readFileSync(join(root, 'static/manifest.json'), 'utf8'));

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? sources(join(dir, e.name)) : /\.(ts|html|css)$/.test(e.name) ? [join(dir, e.name)] : [],
  );
}

describe('privacy & offline guarantees', () => {
  it('is a Manifest V3 extension with only the permissions it needs', () => {
    expect(manifest.manifest_version).toBe(3);
    expect([...manifest.permissions].sort()).toEqual(['alarms', 'offscreen', 'storage']);
    expect(manifest.host_permissions).toBeUndefined();
    expect(manifest.optional_permissions).toBeUndefined();
  });

  it('forbids network connections through its content security policy', () => {
    expect(manifest.content_security_policy.extension_pages).toContain("connect-src 'none'");
  });

  it('makes no network requests and loads nothing remote', () => {
    const allowedUrls = ['https://dorar.net/hadith/sharh/36303']; // a link the user may choose to open
    for (const file of [...sources(join(root, 'src')), ...sources(join(root, 'static'))]) {
      const text = readFileSync(file, 'utf8');
      expect(text, file).not.toMatch(/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/);
      const urls = text.match(/https?:\/\/[^\s'"`)]+/g) ?? [];
      expect(urls.filter((u) => !allowedUrls.includes(u)), file).toEqual([]);
    }
  });

  it('references files that exist in the package', () => {
    for (const path of Object.values<string>(manifest.icons)) {
      expect(() => readFileSync(join(root, 'static', path))).not.toThrow();
    }
    expect(() => readFileSync(join(root, 'static', manifest.action.default_popup))).not.toThrow();
  });
});

describe('naming', () => {
  it('uses the product name "Salli Ala El-Nabi" everywhere it is shown', () => {
    expect(manifest.name).toBe('Salli Ala El-Nabi');
    expect(manifest.short_name).toBe('Salli Ala El-Nabi');
    expect(manifest.action.default_title).toBe('Salli Ala El-Nabi');
    const popup = readFileSync(join(root, 'static/popup.html'), 'utf8');
    expect(popup).toContain('<title>Salli Ala El-Nabi</title>');
    expect(popup).toContain('<h1>Salli Ala El-Nabi</h1>');
  });

  it('no longer shows the old name in any user-facing file', () => {
    const files = [...sources(join(root, 'static')), join(root, 'README.md'), join(root, '../README.md')];
    for (const file of files) expect(readFileSync(file, 'utf8'), file).not.toMatch(/Salli Alal Nabi/i);
  });
});
