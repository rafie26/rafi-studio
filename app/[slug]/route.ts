import { createClient } from '@supabase/supabase-js';
import { renderGiftHtml } from '../gift-renderer';
import { resolveGiftMedia } from '../gift-media';
import type { GiftData, GiftTemplate } from '../gift-config';

export const runtime = 'nodejs';

const headers = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin'
};

function errorPage(status: number) {
  const message = status === 404 ? 'Kado tidak tersedia' : 'Kado belum dapat dimuat';
  const description = status === 404 ? 'Periksa kembali link yang kamu terima.' : 'Silakan coba lagi beberapa saat lagi.';
  return new Response(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${message}</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#f1f6ff;color:#17345f;font-family:Arial,sans-serif;text-align:center}section{padding:32px}img{width:160px}h1{font-size:26px}p{color:#637795;line-height:1.7}a{display:inline-block;margin-top:15px;color:#3168b6}</style></head><body><section><img src="/assets/envelope.webp" alt=""><h1>${message}</h1><p>${description}</p><a href="/">Kembali ke Rafi Studio</a></section></body></html>`, {status,headers});
}

export async function GET(_request: Request, context: {params: Promise<{slug: string}>}) {
  const {slug} = await context.params;
  const reserved = ['admin','api','demo','assets','login','katalog','dashboard'];
  if (slug.length < 3 || slug.length > 60 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || reserved.includes(slug)) return errorPage(404);

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return errorPage(503);

    const supabase = createClient(url,key,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
    });

    const {data,error} = await supabase.rpc('get_published_gift',{p_slug:slug}).abortSignal(AbortSignal.timeout(10000)).maybeSingle();
    if (error) {
      console.error('Gift lookup failed:',error.code);
      return errorPage(503);
    }
    if (!data) return errorPage(404);

    const gift = data as GiftData & {template_slug: GiftTemplate};
    if (!['confess-letter','our-romantic-memories'].includes(gift.template_slug)) return errorPage(404);

    const resolvedGift = await resolveGiftMedia(gift);
    const html = await renderGiftHtml(gift.template_slug,resolvedGift);
    return new Response(html,{status:200,headers});
  } catch {
    console.error('Gift rendering failed');
    return errorPage(503);
  }
}
