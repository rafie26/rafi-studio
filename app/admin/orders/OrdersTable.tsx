'use client';

import { useState, useEffect } from 'react';
import ManageOrder from './ManageOrder';

type Order = {
  id:string;
  orderId:string;
  slug:string;
  sender:string;
  recipient:string;
  status:string;
  expiresAt:string|null;
  createdAt:string;
  updatedAt:string;
  customer:string;
  whatsapp:string;
  price:number;
  payment:string;
  template:string;
  templateSlug:string;
  category:string;
};

export default function OrdersTable({orders}:{orders:Order[]}) {
  const [search,setSearch]=useState('');
  const [status,setStatus]=useState('all');
  const [payment,setPayment]=useState('all');
  const [category,setCategory]=useState('all');
  const [page,setPage]=useState(1);
  const [notice,setNotice]=useState('');
  const [now,setNow]=useState<number|null>(null);
  const perPage=10;

  useEffect(()=>{
    setNow(Date.now());
    const timer=setInterval(()=>setNow(Date.now()),30000);
    return ()=>clearInterval(timer);
  },[]);

  function getStatus(item:Order){
    if(item.status==='published' && item.expiresAt && now!==null && new Date(item.expiresAt).getTime()<=now)return 'expired';
    return item.status;
  }

  const categories=Array.from(new Set(orders.map(item=>item.category).filter(Boolean)));
  const term=search.trim().toLowerCase();
  const filtered=orders.filter(item=>{
    const match=[item.customer,item.sender,item.recipient,item.slug,item.template,item.whatsapp].some(value=>String(value).toLowerCase().includes(term));
    return match && (status==='all'||getStatus(item)===status) && (payment==='all'||item.payment===payment) && (category==='all'||item.category===category);
  });

  const totalPages=Math.max(1,Math.ceil(filtered.length/perPage));
  const currentPage=Math.min(page,totalPages);
  const visible=filtered.slice((currentPage-1)*perPage,currentPage*perPage);
  const formatPrice=(value:number)=>'Rp '+value.toLocaleString('id-ID');
  const formatDate=(value:string)=>new Date(value).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Jakarta'});

  const statusLabels:Record<string,string>={published:'Aktif',draft:'Draft',inactive:'Nonaktif',expired:'Kedaluwarsa'};
  const paymentLabels:Record<string,string>={paid:'Lunas',pending:'Menunggu',cancelled:'Dibatalkan'};

  async function copyLink(slug:string){
    const url=window.location.origin+'/'+encodeURIComponent(slug);
    try{
      await navigator.clipboard.writeText(url);
      setNotice('Link berhasil disalin.');
    }catch{
      setNotice('Salin link secara manual: '+url);
    }
  }

  function resetFilters(){
    setSearch('');setStatus('all');setPayment('all');setCategory('all');setPage(1);
  }

  return (
    <div className="orders-manager">
      <section className="admin-stats">
        {[
          {label:'Total Website',value:orders.length},
          {label:'Website Aktif',value:orders.filter(o=>getStatus(o)==='published').length},
          {label:'Draft',value:orders.filter(o=>o.status==='draft').length},
          {label:'Belum Dibayar',value:orders.filter(o=>o.payment==='pending').length}
        ].map(stat=><article className="admin-stat" key={stat.label}><span>{stat.label}</span><strong>{stat.value}</strong></article>)}
      </section>

      <section className="admin-panel orders-panel">
        <div className="orders-toolbar">
          <input className="orders-search" type="search" aria-label="Cari pesanan" placeholder="Cari pelanggan, penerima atau link..." value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} />
          <select aria-label="Filter kategori" value={category} onChange={e=>{setCategory(e.target.value);setPage(1)}}>
            <option value="all">Semua Kategori</option>
            {categories.map(c=><option key={c} value={c}>{c}</option>)}
          </select>
          <select aria-label="Filter status website" value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}>
            <option value="all">Semua Status</option>
            <option value="published">Aktif</option>
            <option value="draft">Draft</option>
            <option value="inactive">Nonaktif</option>
            <option value="expired">Kedaluwarsa</option>
          </select>
          <select aria-label="Filter pembayaran" value={payment} onChange={e=>{setPayment(e.target.value);setPage(1)}}>
            <option value="all">Semua Pembayaran</option>
            <option value="paid">Lunas</option>
            <option value="pending">Menunggu</option>
            <option value="cancelled">Dibatalkan</option>
          </select>
        </div>

        {notice&&<div className="orders-notice" role="status"><span>{notice}</span><button onClick={()=>setNotice('')} aria-label="Tutup notifikasi">&#215;</button></div>}

        {visible.length>0 ? <>
          <div className="admin-table-wrap">
            <table className="admin-table orders-table">
              <thead><tr><th>Pelanggan</th><th>Template</th><th>Harga</th><th>Pembayaran</th><th>Website</th><th>Aksi</th></tr></thead>
              <tbody>
                {visible.map(item=>{
                  const currentStatus=getStatus(item);
                  const active=currentStatus==='published' && (!item.expiresAt||now!==null);
                  return (
                    <tr key={item.id}>
                      <td><div className="order-customer"><strong>{item.customer}</strong><small>{formatDate(item.createdAt)}</small></div></td>
                      <td><div className="order-template"><strong>{item.template}</strong><small>/{item.slug}</small></div></td>
                      <td>{formatPrice(item.price)}</td>
                      <td><span className={'payment-status '+item.payment}>{paymentLabels[item.payment]||item.payment}</span></td>
                      <td><span className={'website-status '+currentStatus}>{statusLabels[currentStatus]||currentStatus}</span></td>
                      <td><div className="order-actions">
                        <ManageOrder order={item} />
                        <a href={'/admin/editor?id='+encodeURIComponent(item.id)} className="order-view" style={{background:'#3168b6',color:'#ffffff',borderColor:'#3168b6'}} aria-label={'Edit pesanan '+item.customer}>Edit</a>
                        {active&&<><a href={'/'+encodeURIComponent(item.slug)} target="_blank" rel="noopener noreferrer" className="order-view">Buka</a><button className="order-copy" onClick={()=>copyLink(item.slug)}>Salin Link</button></>}
                        <details className="order-detail">
                          <summary>Detail</summary>
                          <div className="order-detail-content">
                            <strong>{item.customer}</strong>
                            <span>Pengirim: {item.sender}</span>
                            <span>Penerima: {item.recipient}</span>
                            <span>WhatsApp: {item.whatsapp||'-'}</span>
                            <span>Masa aktif: {item.expiresAt?formatDate(item.expiresAt):'Tanpa batas waktu'}</span>
                            <span>Diperbarui: {formatDate(item.updatedAt)}</span>
                          </div>
                        </details>
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="orders-pagination">
            <span>Menampilkan {(currentPage-1)*perPage+1}-{Math.min(currentPage*perPage,filtered.length)} dari {filtered.length} pesanan</span>
            <div>
              <button disabled={currentPage===1} onClick={()=>setPage(currentPage-1)}>Sebelumnya</button>
              <span>{currentPage} / {totalPages}</span>
              <button disabled={currentPage===totalPages} onClick={()=>setPage(currentPage+1)}>Selanjutnya</button>
            </div>
          </div>
        </> : <div className="admin-empty">
          <img src="/assets/envelope.webp" alt="" />
          <h3>{orders.length?'Pesanan tidak ditemukan':'Belum ada pesanan'}</h3>
          <p>{orders.length?'Coba kata kunci atau filter lainnya.':'Buat website pertama untuk pelangganmu.'}</p>
          {orders.length?<button className="orders-reset" onClick={resetFilters}>Reset Filter</button>:<a className="orders-add" href="/admin/editor">Tambah Pesanan</a>}
        </div>}
      </section>
    </div>
  );
}
