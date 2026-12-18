import { requireOwner } from '../../supabase-server';
import { notFound } from 'next/navigation';
import GiftEditor from './GiftEditor';
import '../dashboard.css';
import './editor.css';

export const metadata = {
  title: 'Editor Kado - Rafi Studio',
  robots: { index: false, follow: false }
};

export default async function EditorPage({searchParams}:{searchParams:Promise<{id?:string}>}) {
  const { supabase, profile } = await requireOwner();
  const {id} = await searchParams;
  let initialGift = null;

  if(id !== undefined){
    if(typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();

    const {data:gift,error:giftError} = await supabase
      .from('gifts')
      .select('id,slug,sender_name,recipient_name,content,photos,music_url,anniversary_date,status,expires_at,order_id')
      .eq('id',id)
      .maybeSingle();

    if(giftError) throw new Error('Gagal membaca data website pelanggan.');
    if(!gift) notFound();

    const {data:order,error:orderError} = await supabase
      .from('orders')
      .select('id,customer_name,whatsapp,template_id,payment_status,total_price')
      .eq('id',gift.order_id)
      .maybeSingle();

    if(orderError) throw new Error('Gagal membaca data pesanan.');
    if(!order) notFound();

    const {data:product,error:productError} = await supabase
      .from('templates')
      .select('slug,is_active')
      .eq('id',order.template_id)
      .maybeSingle();

    if(productError) throw new Error('Gagal membaca template.');
    if(!product) notFound();
    if(!product.is_active || !['confess-letter','our-romantic-memories'].includes(product.slug)) {
      return <div className="editor-error-page"><h1>Template tidak tersedia</h1><p>Template ini sedang nonaktif atau belum didukung editor.</p><a href="/admin/orders">Kembali ke Daftar Pesanan</a></div>;
    }

    initialGift = {
      id:gift.id,
      template:product.slug,
      customer:order.customer_name,
      whatsapp:order.whatsapp || '',
      slug:gift.slug,
      sender:gift.sender_name,
      recipient:gift.recipient_name,
      content:gift.content || {},
      photos:Array.isArray(gift.photos)?gift.photos:[],
      music:gift.music_url || '',
      date:gift.anniversary_date || '',
      status:gift.status,
      expiresAt:gift.expires_at
    };
  }

  const { data: templates, error } = await supabase
    .from('templates')
    .select('id,slug,name,category,price,cover_url')
    .eq('is_active', true)
    .in('slug', ['confess-letter', 'our-romantic-memories'])
    .order('price', { ascending: true });

  if (error) {
    return (
      <div className="editor-error-page">
        <h1>Gagal memuat template</h1>
        <p>Periksa koneksi database dan coba kembali.</p>
        <a href="/admin/editor">Coba Lagi</a>
      </div>
    );
  }

  if (!templates || templates.length === 0) {
    return (
      <div className="editor-error-page">
        <h1>Belum ada template aktif</h1>
        <p>Aktifkan template terlebih dahulu.</p>
        <a href="/admin">Kembali ke Dashboard</a>
      </div>
    );
  }

  return (
    <GiftEditor
      templates={templates}
      ownerName={profile.name}
      initialGift={initialGift}
      key={initialGift?.id || 'new'}
    />
  );
}
