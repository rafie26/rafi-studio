'use server';

import { requireOwner } from '../../supabase-server';
import { revalidatePath } from 'next/cache';
import { previewGift } from './preview';
import { validGiftMedia } from '../../gift-media';
import type { GiftData, GiftTemplate } from '../../gift-config';

type SaveInput = {
  template: GiftTemplate;
  customer: string;
  whatsapp: string;
  slug: string;
  gift: GiftData;
  status: 'draft' | 'published' | 'inactive';
  giftId?: string | null;
};

export async function saveGift(input: SaveInput) {
  const { supabase, profile } = await requireOwner();
  const fail = (error:string) => ({success:false,error,id:'',slug:''});

  if (!input || typeof input.slug !== 'string' || typeof input.customer !== 'string' || typeof input.whatsapp !== 'string' || !input.gift) return fail('Data pesanan tidak valid.');

  const slug = input.slug.trim().toLowerCase();
  const reserved = ['admin','api','demo','assets','login','katalog','dashboard'];

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length < 3 || slug.length > 60 || reserved.includes(slug)) return fail('Link website tidak valid atau sudah dicadangkan.');
  if (!input.customer.trim() || input.customer.length > 80) return fail('Nama pelanggan wajib diisi, maksimal 80 karakter.');
  if (input.whatsapp.length > 20) return fail('Nomor WhatsApp terlalu panjang.');
  if (typeof input.gift.sender_name !== 'string' || typeof input.gift.recipient_name !== 'string' || !input.gift.sender_name.trim() || !input.gift.recipient_name.trim()) return fail('Nama pengirim dan penerima wajib diisi.');
  if (!['draft','published','inactive'].includes(input.status)) return fail('Status tidak valid.');
  if (input.giftId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.giftId)) return fail('ID pesanan tidak valid.');

  if (!Array.isArray(input.gift.photos) || input.gift.photos.some(value=>!validGiftMedia(value,'photo',profile.id))) return fail('Foto tidak valid atau tidak memiliki izin akses.');
  if (input.gift.music_url && !validGiftMedia(input.gift.music_url,'music',profile.id)) return fail('Musik tidak valid atau tidak memiliki izin akses.');

  const validation = await previewGift(input.template,input.gift);
  if (validation.error) return fail(validation.error);

  const {data,error} = await supabase.rpc('save_gift_order',{
    p_template_slug:input.template,
    p_customer_name:input.customer.trim(),
    p_whatsapp:input.whatsapp.trim() || null,
    p_slug:slug,
    p_sender:input.gift.sender_name.trim(),
    p_recipient:input.gift.recipient_name.trim(),
    p_content:input.gift.content,
    p_photos:input.gift.photos,
    p_music:input.gift.music_url || null,
    p_date:input.gift.anniversary_date || null,
    p_status:input.status,
    p_gift_id:input.giftId || null
  });

  if (error) {
    if (error.code === '23505') return fail('Link sudah digunakan. Silakan pilih link lain.');
    if (error.code === 'PGRST202') return fail('Fungsi penyimpanan Supabase belum tersedia.');
    if (error.code === '42501') return fail('Akun tidak memiliki izin penyimpanan.');
    return fail('Pesanan gagal disimpan. Periksa data dan koneksi.');
  }

  revalidatePath('/admin');
  revalidatePath('/admin/orders');
  return {success:true,error:'',id:String(data),slug};
}
