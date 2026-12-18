import { requireOwner } from '../../supabase-server';
import { logoutOwner } from '../actions';
import '../dashboard.css';
import './orders.css';
import OrdersTable from './OrdersTable';

export default async function OrdersPage() {
  const { supabase, profile } = await requireOwner();

  const { data, error } = await supabase
    .from('gifts')
    .select(`
      id,
      order_id,
      slug,
      sender_name,
      recipient_name,
      status,
      expires_at,
      created_at,
      updated_at,
      orders!inner(
        id,
        customer_name,
        whatsapp,
        total_price,
        payment_status,
        templates!inner(name,slug,category)
      )
    `)
    .order('created_at', { ascending: false });

  const records = (data ?? []).map((gift) => {
    const order = Array.isArray(gift.orders) ? gift.orders[0] : gift.orders;
    const template = Array.isArray(order?.templates) ? order.templates[0] : order?.templates;
    return {
      id: gift.id,
      orderId: gift.order_id,
      slug: gift.slug,
      sender: gift.sender_name,
      recipient: gift.recipient_name,
      status: gift.status,
      expiresAt: gift.expires_at,
      createdAt: gift.created_at,
      updatedAt: gift.updated_at,
      customer: order?.customer_name ?? '-',
      whatsapp: order?.whatsapp ?? '',
      price: order?.total_price ?? 0,
      payment: order?.payment_status ?? 'pending',
      template: template?.name ?? '-',
      templateSlug: template?.slug ?? '',
      category: template?.category ?? ''
    };
  });

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-logo" href="/">rafi studio<span>.</span></a>
        <nav className="admin-nav" aria-label="Navigasi admin">
          <a href="/admin">Dashboard</a>
          <a href="/admin/editor">+ Tambah Pesanan</a>
          <a href="/admin/orders" className="active">Daftar Pesanan</a>
          <a href="/#katalog">Lihat Katalog</a>
          <a href="/">Lihat Website</a>
        </nav>
        <div className="admin-account">
          <div className="admin-avatar">{profile.name.charAt(0).toUpperCase()}</div>
          <div><strong>{profile.name}</strong><small>Owner</small></div>
        </div>
        <form action={logoutOwner}>
          <button className="admin-logout" type="submit">Keluar</button>
        </form>
      </aside>
      <div className="admin-content">
        <header className="admin-header">
          <div>
            <h1>Daftar Pesanan</h1>
            <p>Kelola seluruh pesanan dan website pelanggan.</p>
          </div>
          <a href="/admin/editor" className="orders-add">+ Tambah Pesanan</a>
        </header>
        {error ? (
          <section className="admin-panel">
            <p role="alert">Gagal memuat data pesanan.</p>
            <a href="/admin/orders" className="admin-refresh">Coba Lagi</a>
          </section>
        ) : (
          <OrdersTable orders={records} />
        )}
      </div>
    </div>
  );
}
