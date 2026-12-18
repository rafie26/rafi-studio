'use server';

import { requireOwner } from '../../supabase-server';
import { revalidatePath } from 'next/cache';

const validId = (id:string) => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export async function updatePayment(orderId:string,status:string) {
  const {supabase} = await requireOwner();
  if(!validId(orderId)) return {success:false,message:'ID pesanan tidak valid.'};
  if(!['pending','paid','cancelled'].includes(status)) return {success:false,message:'Status pembayaran tidak valid.'};

  const {data,error} = await supabase.from('orders').update({payment_status:status}).eq('id',orderId).select('id').maybeSingle();

  if(error || !data) return {success:false,message:'Status pembayaran gagal diperbarui.'};

  revalidatePath('/admin');
  revalidatePath('/admin/orders');
  return {success:true,message:'Status pembayaran berhasil diperbarui.'};
}

export async function updateWebsiteStatus(giftId:string,status:string) {
  const {supabase} = await requireOwner();
  if(!validId(giftId)) return {success:false,message:'ID website tidak valid.'};
  if(!['published','inactive','draft'].includes(status)) return {success:false,message:'Status website tidak valid.'};

  let query = supabase.from('gifts').update({status,updated_at:new Date().toISOString()}).eq('id',giftId);
  if(status==='published'){
    query=query.or('expires_at.is.null,expires_at.gt.'+new Date().toISOString());
  }
  const {data,error} = await query.select('slug').maybeSingle();
  if(error || !data) return {success:false,message:status==='published'?'Gagal mengaktifkan website. Periksa masa aktifnya.':'Status website gagal diperbarui.'};

  revalidatePath('/admin');
  revalidatePath('/admin/orders');
  revalidatePath('/'+data.slug);
  return {success:true,message:'Status website berhasil diperbarui.'};
}

export async function updateExpiration(giftId:string,duration:string,customDate?:string) {
  const {supabase} = await requireOwner();
  if(!validId(giftId)) return {success:false,message:'ID website tidak valid.'};
  const allowed=['7','30','90','365','lifetime','custom'];
  if(!allowed.includes(duration)) return {success:false,message:'Durasi tidak valid.'};

  const {data:gift,error:readError}=await supabase.from('gifts').select('expires_at,updated_at').eq('id',giftId).maybeSingle();
  if(readError || !gift) return {success:false,message:'Website tidak ditemukan.'};

  let expiresAt:string|null=null;
  if(duration==='custom'){
    if(!customDate || !/^\d{4}-\d{2}-\d{2}$/.test(customDate)) return {success:false,message:'Pilih tanggal yang valid.'};
    const end=new Date(customDate+'T23:59:59.999+07:00');
    if(!Number.isFinite(end.getTime()) || end.getTime()<=Date.now() || new Date(end.getTime()+25200000).toISOString().slice(0,10)!==customDate) return {success:false,message:'Tanggal kedaluwarsa tidak valid atau sudah lewat.'};
    expiresAt=end.toISOString();
  }else if(duration!=='lifetime'){
    const previous=gift.expires_at?new Date(gift.expires_at).getTime():0;
    const start=Math.max(Date.now(),previous);
    expiresAt=new Date(start+Number(duration)*86400000).toISOString();
  }

  const {data,error}=await supabase.from('gifts').update({expires_at:expiresAt,updated_at:new Date().toISOString()}).eq('id',giftId).eq('updated_at',gift.updated_at).select('slug').maybeSingle();
  if(error || !data) return {success:false,message:'Masa aktif gagal diperbarui. Muat ulang dan coba lagi.'};

  revalidatePath('/admin');
  revalidatePath('/admin/orders');
  revalidatePath('/'+data.slug);
  return {success:true,message:'Masa aktif berhasil diperbarui.'};
}
