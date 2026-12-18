import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { buildGiftConfig, type GiftData, type GiftTemplate } from './gift-config';

const templateFolders: Record<GiftTemplate,string> = {
  'confess-letter': 'confess',
  'our-romantic-memories': 'romantic-website'
};

function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export async function renderGiftHtml(template: GiftTemplate, gift: GiftData): Promise<string> {
  if (!Object.prototype.hasOwnProperty.call(templateFolders, template)) {
    throw new Error('Template tidak tersedia');
  }

  const folder = templateFolders[template];
  const file = path.join(process.cwd(), 'public', 'demo', folder, 'index.html');
  let html = await readFile(file, 'utf8');
  const config = buildGiftConfig(template, gift);
  const json = safeJson(config);

  const base = `<base href="/demo/${folder}/">`;
  const meta = '<meta name="robots" content="noindex,nofollow,noarchive">';
  html = html.replace(/<head>/i, () => '<head>' + base + meta);

  const configPattern = /<script\s+src=["']config\.js["']\s*><\/script>/i;
  if (!configPattern.test(html)) {
    throw new Error('Konfigurasi template tidak ditemukan');
  }

  const script = template === 'confess-letter'
    ? `<script>window.gift = ${json};</script>`
    : `<script>const CONFIG = ${json};</script>`;

  html = html.replace(configPattern, () => script);

  if (template === 'our-romantic-memories') {
    html = html.replace(/src=["']assets\/photos\/p[1-5]\.jpg["']/gi, '');
  }

  return html;
}
