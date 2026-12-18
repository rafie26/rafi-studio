import { requireOwner } from '../../supabase-server';
import { logoutOwner } from '../actions';
import QRGenerator from './QRGenerator';
import '../dashboard.css';
import './qr.css';

export const metadata = {
  title: 'QR Code Generator | Rafi Studio',
  robots: { index:false, follow:false }
};

export default async function QRPage(){
  const {supabase,profile}=await requireOwner();
  const now=new Date().toISOString();
  const {data,error}=await supabase
    .from('gifts')
    .select('id,slug,recipient_name')
    .eq('status','published')
    .or(`expires_at.is.null,expires_at.gt.${now}`)
    .order('recipient_name',{ascending:true});

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <a className="admin-logo" href="/">rafi studio<span>.</span></a>
        <nav className="admin-nav" aria-label="Navigasi admin">
          <a href="/admin">Dashboard</a>
          <a href="/admin/editor">Tambah Pesanan</a>
          <a href="/admin/orders">Daftar Pesanan</a>
          <a href="/admin/qr" className="active" aria-current="page">QR Generator</a>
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
      <main className="admin-content qr-page">
        <header className="admin-header">
          <div>
            <h1>QR Code Generator</h1>
            <p>Buat QR romantis untuk setiap kado digital.</p>
          </div>
          <a className="admin-refresh" href="/admin/orders">Daftar Pesanan</a>
        </header>
        {error&&<p role="alert">Daftar website gagal dimuat. Kamu tetap bisa memasukkan link secara manual.</p>}
        <QRGenerator gifts={(data||[]).map(g=>({id:String(g.id),slug:g.slug,recipient:g.recipient_name||g.slug}))}/>
      </main>
    </div>
  );
}
