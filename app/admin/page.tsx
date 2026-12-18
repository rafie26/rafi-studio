import { requireOwner } from '../supabase-server';
import { logoutOwner } from './actions';
import './dashboard.css';

export default async function AdminDashboard() {
  const { supabase, profile } = await requireOwner();
  const now = new Date().toISOString();

  const [orders, gifts, templates, recent, payments] = await Promise.all([
    supabase.from('orders').select('id', { count: 'exact', head: true }),
    supabase.from('gifts').select('id', { count: 'exact', head: true }).eq('status', 'published').or(`expires_at.is.null,expires_at.gt.${now}`),
    supabase.from('templates').select('id', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('orders').select('id,customer_name,total_price,payment_status,created_at').order('created_at', { ascending: false }).limit(5),
    supabase.from('orders').select('total_price', { count: 'exact' }).eq('payment_status', 'paid')
  ]);

  const formatPrice = (amount: number) => 'Rp ' + amount.toLocaleString('id-ID');
  const totalRevenue = payments.data?.reduce((sum, item) => sum + Number(item.total_price ?? 0), 0) ?? 0;
  const revenueComplete = !payments.error && payments.count === payments.data?.length;

  const stats = [
    { label: 'Total Pesanan', value: orders.error ? '-' : String(orders.count ?? 0) },
    { label: 'Pendapatan', value: revenueComplete ? formatPrice(totalRevenue) : '-' },
    { label: 'Website Aktif', value: gifts.error ? '-' : String(gifts.count ?? 0) },
    { label: 'Template Aktif', value: templates.error ? '-' : String(templates.count ?? 0) }
  ];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-logo" href="/">rafi studio<span>.</span></a>
        <nav className="admin-nav" aria-label="Navigasi admin">
          <a href="/admin" className="active">Dashboard</a>
          <a href="/admin/editor">+ Tambah Pesanan</a>
          <a href="/admin/orders">Daftar Pesanan</a>
          <a href="/admin/qr">QR Generator</a>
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
            <h1>Dashboard</h1>
            <p>Selamat datang kembali, {profile.name}.</p>
          </div>
          <a className="admin-refresh" href="/admin">Perbarui data</a>
        </header>
        <section className="admin-stats" aria-label="Ringkasan bisnis">
          {stats.map((item) => (
            <article className="admin-stat" key={item.label}>
              <span>{item.label}</span>
              <strong>{item.value}</strong>
            </article>
          ))}
        </section>
        {(orders.error || gifts.error || templates.error || !revenueComplete) && <p role="alert">Sebagian statistik belum dapat ditampilkan.</p>}
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <h2>Pesanan Terbaru</h2>
          </div>
          {recent.error ? <p role="alert">Data pesanan gagal dimuat.</p> : recent.data?.length ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Pelanggan</th><th>Tanggal</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                  {recent.data.map((order) => (
                    <tr key={order.id}>
                      <td>{order.customer_name}</td>
                      <td>{new Date(order.created_at).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })}</td>
                      <td>{order.total_price == null ? '-' : formatPrice(order.total_price)}</td>
                      <td><span className={'payment-status ' + order.payment_status}>{order.payment_status === 'paid' ? 'Lunas' : order.payment_status === 'cancelled' ? 'Dibatalkan' : 'Menunggu'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty">
              <img src="/assets/envelope.webp" alt="" />
              <h3>Belum ada pesanan</h3>
              <p>Pesanan pelanggan akan muncul di sini.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
