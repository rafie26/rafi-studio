'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { updatePayment, updateWebsiteStatus, updateExpiration } from './actions';

type Order = {
  id:string;
  orderId:string;
  customer:string;
  recipient:string;
  template:string;
  slug:string;
  status:string;
  payment:string;
  expiresAt:string|null;
};

type Result = {success:boolean;message:string};

export default function ManageOrder({order}:{order:Order}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const router=useRouter();
  const [payment,setPayment]=useState(order.payment);
  const [status,setStatus]=useState(order.status);
  const [duration,setDuration]=useState('');
  const [customDate,setCustomDate]=useState('');
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState<Result|null>(null);

  function openDialog(){
    setPayment(order.payment);
    setStatus(order.status);
    setDuration('');
    setCustomDate('');
    setResult(null);
    dialog.current?.showModal();
  }

  async function execute(action:()=>Promise<Result>){
    if(busy)return;
    setBusy(true);
    setResult(null);
    try{
      const response=await action();
      setResult(response);
      if(response.success){
        setDuration('');
        setCustomDate('');
        router.refresh();
      }
    }catch{
      setResult({success:false,message:'Terjadi kesalahan. Periksa koneksi dan coba lagi.'});
    }finally{
      setBusy(false);
    }
  }

  const expiration=order.expiresAt?new Date(order.expiresAt).toLocaleString('id-ID',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB':'Tanpa batas waktu';

  return (
    <>
      <button type="button" className="manage-trigger" onClick={openDialog}>Kelola</button>
      <dialog ref={dialog} className="manage-dialog" aria-label="Kelola pesanan" onCancel={e=>{if(busy)e.preventDefault()}}>
        <div className="manage-content">
          <div className="manage-heading">
            <div><h2>Kelola Pesanan</h2><p>{order.customer}</p></div>
            <button type="button" disabled={busy} className="manage-close" aria-label="Tutup" onClick={()=>dialog.current?.close()}>&#215;</button>
          </div>

          <div className="manage-summary">
            <div><span>Template</span><strong>{order.template}</strong></div>
            <div><span>Penerima</span><strong>{order.recipient}</strong></div>
            <div><span>Link</span><strong>/{order.slug}</strong></div>
            <div><span>Masa aktif</span><strong>{expiration}</strong></div>
          </div>

          <section className="manage-section">
            <h3>Status Pembayaran</h3>
            <div className="manage-row">
              <select aria-label="Status pembayaran" value={payment} disabled={busy} onChange={e=>setPayment(e.target.value)}>
                <option value="pending">Menunggu Pembayaran</option>
                <option value="paid">Lunas</option>
                <option value="cancelled">Dibatalkan</option>
              </select>
              <button type="button" disabled={busy||payment===order.payment} onClick={()=>execute(()=>updatePayment(order.orderId,payment))}>Simpan</button>
            </div>
          </section>

          <section className="manage-section">
            <h3>Status Website</h3>
            <div className="manage-row">
              <select aria-label="Status website" value={status} disabled={busy} onChange={e=>setStatus(e.target.value)}>
                <option value="published">Aktif</option>
                <option value="draft">Draft</option>
                <option value="inactive">Nonaktif</option>
              </select>
              <button type="button" disabled={busy||status===order.status} onClick={()=>{if(status!=='published'&&!window.confirm('Website pelanggan akan berhenti dapat diakses. Lanjutkan?'))return;execute(()=>updateWebsiteStatus(order.id,status))}}>Simpan</button>
            </div>
            <p>Website hanya dapat dibuka ketika berstatus aktif dan belum kedaluwarsa.</p>
          </section>

          <section className="manage-section">
            <h3>Pengaturan Masa Aktif</h3>
            <div className="manage-row">
              <select aria-label="Durasi website" value={duration} disabled={busy} onChange={e=>setDuration(e.target.value)}>
                <option value="">Pilih durasi</option>
                <option value="7">Tambah 7 hari</option>
                <option value="30">Tambah 30 hari</option>
                <option value="90">Tambah 90 hari</option>
                <option value="365">Tambah 365 hari</option>
                <option value="custom">Tanggal khusus</option>
                <option value="lifetime">Lifetime</option>
              </select>
              <button type="button" disabled={busy||!duration||(duration==='custom'&&!customDate)} onClick={()=>{if(order.status==='published'&&order.expiresAt&&new Date(order.expiresAt).getTime()<=Date.now()&&!window.confirm('Perubahan masa aktif akan membuka kembali website pelanggan. Lanjutkan?'))return;execute(()=>updateExpiration(order.id,duration,customDate))}}>Terapkan</button>
            </div>
            {duration==='custom'&&<input type="date" aria-label="Tanggal kedaluwarsa" value={customDate} onChange={e=>setCustomDate(e.target.value)} disabled={busy} />}
            <p>Durasi ditambahkan dari masa aktif yang tersisa. Untuk website lifetime, durasi dihitung dari sekarang.</p>
          </section>

          {busy&&<div className="manage-loading" role="status">Menyimpan perubahan...</div>}
          {result&&<div role="status" className={'manage-result '+(result.success?'success':'error')}>{result.message}</div>}

          <div className="manage-footer">
            <button type="button" disabled={busy} onClick={()=>dialog.current?.close()}>Selesai</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
