'use client';

import { useState, useEffect } from 'react';
import { previewGift } from './preview';
import { saveGift } from './save';
import MediaFields from './MediaFields';
import { giftLimits, type GiftTemplate, type GiftData } from '../../gift-config';

type Template = {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  cover_url: string | null;
};

type InitialGift = {
  id:string;
  template:string;
  customer:string;
  whatsapp:string;
  slug:string;
  sender:string;
  recipient:string;
  content:Partial<typeof defaults> & {catatan?:string[][];youtubeId?:string};
  photos:string[];
  music:string;
  date:string;
  status:string;
  expiresAt:string|null;
};

type Props = {
  templates: Template[];
  ownerName: string;
  initialGift?: InitialGift | null;
};

const defaults = {
  pembuka: 'Ada sesuatu yang sudah lama ingin aku sampaikan. Boleh aku meminjam sedikit waktumu?',
  kenangan: 'Mengenalmu adalah salah satu hal paling menyenangkan dalam hidupku.',
  pengakuan: 'Aku sudah lama memendam perasaan ini. Aku ingin jujur tentang apa yang aku rasakan.',
  pertanyaan: 'Maukah kamu jalan bareng aku?',
  diterima: 'Terima kasih sudah menerima perasaanku. Semoga ini menjadi awal cerita yang indah untuk kita.',
  ditolak: 'Tidak apa-apa. Terima kasih sudah membaca semuanya. Semoga kamu selalu bahagia.',
  letter: 'Selamat anniversary, sayang. Terima kasih sudah hadir dalam hidupku dan menjadi bagian dari setiap cerita indahku.',
  momentLetter: 'Setiap detik bersamamu adalah kenangan yang sangat berharga. Semoga kita terus tumbuh bersama.',
  songTitle: 'Our Favorite Song',
  videoUrl: ''
};

function Field({label,value,onChange,max,multiline=false,placeholder='',type='text'}:{label:string;value:string;onChange:(value:string)=>void;max:number;multiline?:boolean;placeholder?:string;type?:string}) {
  const count = Array.from(value).length;
  const update = (text:string) => onChange(Array.from(text).slice(0,max).join(''));
  return (
    <label className="editor-field">
      <span className="field-heading"><span>{label}</span><small className={count>=max?'limit-reached':''}>{count}/{max}</small></span>
      {multiline ? <textarea rows={4} value={value} placeholder={placeholder} onChange={e=>update(e.target.value)} /> : <input type={type} value={value} placeholder={placeholder} onChange={e=>update(e.target.value)} />}
    </label>
  );
}

export default function GiftEditor({templates,ownerName,initialGift}:Props) {
  const [template,setTemplate] = useState<GiftTemplate>((initialGift?.template || templates[0].slug) as GiftTemplate);
  const [customer,setCustomer] = useState(initialGift?.customer || '');
  const [whatsapp,setWhatsapp] = useState(initialGift?.whatsapp || '');
  const [slug,setSlug] = useState(initialGift?.slug || '');
  const [sender,setSender] = useState(initialGift?.sender || '');
  const [recipient,setRecipient] = useState(initialGift?.recipient || '');
  const [content,setContent] = useState<typeof defaults>(()=>{
    const values={...defaults};
    if(initialGift){
      for(const key of Object.keys(defaults) as (keyof typeof defaults)[]){
        const value=key==='videoUrl'?(initialGift.content.videoUrl??initialGift.content.youtubeId):initialGift.content[key];
        values[key]=typeof value==='string'?value:'';
      }
    }
    return values;
  });
  const [date,setDate] = useState(initialGift?.date || '');
  const [notes,setNotes] = useState<string[][]>(()=>{
    if(initialGift){
      const saved=initialGift.content.catatan;
      return Array.from({length:3},(_,i)=>[typeof saved?.[i]?.[0]==='string'?saved[i][0]:'',typeof saved?.[i]?.[1]==='string'?saved[i][1]:'']);
    }
    return [['Senyummu','Senyummu selalu membuat hariku lebih baik.'],['Kebaikanmu','Aku menyukai caramu memperhatikan orang lain.'],['Tentang kamu','Aku merasa nyaman setiap kali bersamamu.']];
  });
  const [photos,setPhotos] = useState<string[]>(initialGift?.photos || []);
  const [music,setMusic] = useState(initialGift?.music || '');
  const [html,setHtml] = useState('');
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [device,setDevice] = useState<'mobile'|'desktop'>('mobile');
  const [refresh,setRefresh] = useState(0);
  const [origin,setOrigin] = useState('');
  const [giftId,setGiftId] = useState<string|null>(initialGift?.id || null);
  const [saving,setSaving] = useState(false);
  const [uploading,setUploading] = useState(false);
  const [published,setPublished] = useState(initialGift?.status==='published');
  const [savedSlug,setSavedSlug] = useState(initialGift?.slug || '');
  const [saveMessage,setSaveMessage] = useState('');
  const [saveError,setSaveError] = useState('');
  const [copied,setCopied] = useState(false);
  const [savedSnapshot,setSavedSnapshot] = useState(()=>initialGift?JSON.stringify({template,customer,whatsapp,slug,sender,recipient,content,notes,photos,music,date}):'');
  const confess = template === 'confess-letter';
  const selected = templates.find(t=>t.slug===template);
  const maxPhotos = confess ? giftLimits.confessPhotos : giftLimits.anniversaryPhotos;

  useEffect(()=>{setOrigin(window.location.origin)},[]);

  const snapshot=JSON.stringify({template,customer,whatsapp,slug,sender,recipient,content,notes,photos,music,date});
  const hasChanges=snapshot!==savedSnapshot;

  async function handleSave(status:'draft'|'published'){
    if(saving||uploading)return;
    setSaveMessage('');
    setSaveError('');
    setCopied(false);
    if(!customer.trim()||!sender.trim()||!recipient.trim()||!slug.trim()){
      setSaveError('Lengkapi nama pelanggan, pengirim, penerima, dan link website.');
      return;
    }
    if(!confess && status==='published' && !date){
      setSaveError('Tanggal anniversary wajib diisi sebelum publish.');
      return;
    }
    setSaving(true);
    try{
      const gift:GiftData={
        sender_name:sender.trim(),
        recipient_name:recipient.trim(),
        content:confess?{pembuka:content.pembuka,kenangan:content.kenangan,pengakuan:content.pengakuan,pertanyaan:content.pertanyaan,diterima:content.diterima,ditolak:content.ditolak,catatan:notes}:{letter:content.letter,momentLetter:content.momentLetter,songTitle:content.songTitle,videoUrl:content.videoUrl.trim()},
        photos:photos.filter(Boolean).slice(0,maxPhotos),
        music_url:confess?null:music||null,
        anniversary_date:confess?null:date||null
      };
      const result=await saveGift({template,customer,whatsapp,slug,gift,status,giftId});
      if(!result.success){setSaveError(result.error);return;}
      setGiftId(result.id);
      if(!giftId){window.history.replaceState(null,'','/admin/editor?id='+encodeURIComponent(result.id));}
      setSavedSlug(result.slug);
      setPublished(status==='published');
      setSavedSnapshot(snapshot);
      setSaveMessage(status==='published'?'Website berhasil dipublikasikan.':'Draft berhasil disimpan.');
    }catch{
      setSaveError('Gagal menyimpan pesanan. Periksa koneksi dan sesi login.');
    }finally{setSaving(false);}
  }

  async function copyGiftLink(){
    try{
      await navigator.clipboard.writeText(origin+'/'+savedSlug);
      setCopied(true);
      setTimeout(()=>setCopied(false),2500);
    }catch{setSaveError('Tidak dapat menyalin otomatis. Salin link secara manual.');}
  }

  function updateContent(key:keyof typeof defaults,value:string){
    setContent(previous=>({...previous,[key]:value}));
  }

  function updateNote(index:number,column:number,value:string){
    setNotes(previous=>previous.map((note,i)=>i===index?note.map((part,j)=>j===column?value:part):note));
  }

  useEffect(()=>{
    let active=true;
    const timer=setTimeout(async()=>{
      setLoading(true);
      setError('');
      const gift:GiftData={
        sender_name:sender||'Seseorang',
        recipient_name:recipient||'Kamu',
        content:confess?{pembuka:content.pembuka,kenangan:content.kenangan,pengakuan:content.pengakuan,pertanyaan:content.pertanyaan,diterima:content.diterima,ditolak:content.ditolak,catatan:notes}:{letter:content.letter,momentLetter:content.momentLetter,songTitle:content.songTitle,videoUrl:content.videoUrl.trim()},
        photos:photos.filter(Boolean).slice(0,maxPhotos),
        music_url:confess?null:music||null,
        anniversary_date:confess?null:date||null
      };
      try{
        const result=await previewGift(template,gift);
        if(!active)return;
        if(result.error){setError(result.error);return;}
        setHtml(result.html);
      }catch{
        if(active)setError('Preview gagal dimuat. Periksa koneksi atau sesi login.');
      }finally{
        if(active)setLoading(false);
      }
    },650);
    return ()=>{active=false;clearTimeout(timer)};
  },[template,sender,recipient,content,notes,photos,music,date,refresh,confess,maxPhotos]);

  return (
    <div className="gift-editor">
      <header className="editor-header">
        <div className="editor-header-left">
          <a href={initialGift?'/admin/orders':'/admin'} className="editor-back">&#8592; {initialGift?'Daftar Pesanan':'Dashboard'}</a>
          <div className="editor-divider" />
          <strong>{giftId?'Edit Pesanan':'Tambah Pesanan'}</strong>
        </div>
        <div className="editor-header-right">
          {!published&&<button type="button" className="editor-draft-btn" disabled={saving||uploading} onClick={()=>handleSave('draft')}>Simpan Draft</button>}
          <button type="button" className="editor-publish-btn" disabled={saving||uploading} onClick={()=>handleSave('published')}>{saving?'Menyimpan...':published?'Update Website':'Publish Website'}</button>
          <span>{ownerName}</span>
          <span className="editor-avatar">{ownerName.charAt(0).toUpperCase()}</span>
        </div>
      </header>

      {(saveMessage||saveError||published)&&<div className="editor-save-feedback" aria-live="polite">
        {saveError&&<div className="editor-save-error" role="alert">{saveError}</div>}
        {saveMessage&&!hasChanges&&<div className="editor-save-success">{saveMessage}</div>}
        {published&&savedSlug&&<div className="published-link-box">
          <input aria-label="Link website pelanggan" readOnly value={origin+'/'+savedSlug} onFocus={e=>e.target.select()} />
          <button type="button" onClick={copyGiftLink}>{copied?'Tersalin!':'Salin Link'}</button>
          <a href={'/admin/qr?slug='+encodeURIComponent(savedSlug)} target="_blank" rel="noopener noreferrer">Buat QR</a>
          <a href={'/'+savedSlug} target="_blank" rel="noopener noreferrer">Buka Website</a>
        </div>}
      </div>}
      <div className="editor-layout">
        <div className="editor-form-area">
          <section className="editor-card">
            <h2>Pilih Template</h2>
            <div className="editor-template-grid">
              {templates.map(item=>(
                <button type="button" key={item.id} className={'editor-template '+(template===item.slug?'chosen':'')} disabled={saving||uploading||Boolean(giftId)} aria-pressed={template===item.slug} onClick={()=>{if(template!==item.slug){setHtml('');setLoading(true);setTemplate(item.slug as GiftTemplate)}}}>
                  <img src={item.cover_url||'/assets/envelope.webp'} alt={item.name} />
                  <div className="editor-template-info">
                    <strong>{item.name}</strong>
                    <small>Rp {item.price.toLocaleString('id-ID')}</small>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="editor-card">
            <h2>Informasi Pesanan</h2>
            {initialGift?.status==='inactive'&&!published&&<p role="status">Website ini sedang nonaktif. Klik Publish Website untuk mengaktifkannya kembali.</p>}
            {initialGift?.expiresAt&&<p>Masa aktif sampai {new Date(initialGift.expiresAt).toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta'})}</p>}
            <Field label="Nama pelanggan" value={customer} onChange={setCustomer} max={80} placeholder="Nama pembeli" />
            <Field label="WhatsApp" value={whatsapp} onChange={setWhatsapp} max={20} type="tel" placeholder="08xxxxxxxxxx" />
            <Field label="Link website" value={slug} onChange={v=>setSlug(v.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,''))} max={60} placeholder="untuk-nadya" />
            <div className="editor-url">{origin}/{slug||'nama-pelanggan'}</div>
          </section>

          <section className="editor-card">
            <h2>Personalisasi Kado</h2>
            <div className="editor-two-fields">
              <Field label="Nama pengirim" value={sender} onChange={setSender} max={giftLimits.sender_name} placeholder="Rafi" />
              <Field label="Nama penerima" value={recipient} onChange={setRecipient} max={giftLimits.recipient_name} placeholder="Nadya" />
            </div>
            {confess ? <>
              <Field label="Pesan pembuka" value={content.pembuka} onChange={v=>updateContent('pembuka',v)} max={giftLimits.pembuka} multiline />
              <h3>Catatan Kecil</h3>
              {notes.map((note,i)=>(
                <div className="editor-note" key={i}>
                  <Field label={'Judul catatan '+(i+1)} value={note[0]} onChange={v=>updateNote(i,0,v)} max={giftLimits.catatanTitle} />
                  <Field label="Isi catatan" value={note[1]} onChange={v=>updateNote(i,1,v)} max={giftLimits.catatanText} multiline />
                </div>
              ))}
              <Field label="Pesan kenangan" value={content.kenangan} onChange={v=>updateContent('kenangan',v)} max={giftLimits.kenangan} multiline />
              <Field label="Isi pengakuan" value={content.pengakuan} onChange={v=>updateContent('pengakuan',v)} max={giftLimits.pengakuan} multiline />
              <Field label="Pertanyaan confess" value={content.pertanyaan} onChange={v=>updateContent('pertanyaan',v)} max={giftLimits.pertanyaan} />
              <Field label="Pesan jika diterima" value={content.diterima} onChange={v=>updateContent('diterima',v)} max={giftLimits.diterima} multiline />
              <Field label="Pesan jika ditolak" value={content.ditolak} onChange={v=>updateContent('ditolak',v)} max={giftLimits.ditolak} multiline />
            </> : <>
              <label className="editor-field"><span>Tanggal Anniversary</span><input type="date" value={date} onChange={e=>setDate(e.target.value)} /></label>
              <Field label="Surat Anniversary" value={content.letter} onChange={v=>updateContent('letter',v)} max={giftLimits.letter} multiline />
              <label className="editor-field">
                <span className="field-heading">
                  <span>Pesan Moment</span>
                  <small>{Array.from(content.momentLetter).length.toLocaleString('id-ID')} karakter</small>
                </span>
                <textarea rows={8} value={content.momentLetter} onChange={e=>updateContent('momentLetter',e.target.value)} placeholder="Tulis pesan panjang untuk orang tersayang..." style={{resize:'vertical',minHeight:160}} />
                <small style={{color:'#70839e'}}>Tanpa batas karakter. Pesan akan bergulir otomatis.</small>
              </label>
              <Field label="Judul lagu" value={content.songTitle} onChange={v=>updateContent('songTitle',v)} max={giftLimits.songTitle} />
              <Field label="Link Video" value={content.videoUrl} onChange={v=>updateContent('videoUrl',v)} max={giftLimits.videoUrl} placeholder="Tempel link video di sini" />
              <p style={{fontSize:12,color:'#657c9b',lineHeight:1.6,margin:'-6px 0 16px'}}>Mendukung YouTube, Google Drive, Vimeo, MP4, dan WebM. Link lainnya akan ditampilkan sebagai tombol Tonton Video.</p>

            </>}
          </section>

          <MediaFields
            photos={photos}
            setPhotos={setPhotos}
            music={music}
            setMusic={setMusic}
            maxPhotos={maxPhotos}
            showMusic={!confess}
            disabled={saving||uploading}
            onBusy={setUploading}
          />
        </div>

        <aside className="editor-preview-area">
          <div className="preview-sticky">
            <div className="preview-toolbar">
              <div><h2>Live Preview</h2><small>{selected?.name}</small></div>
              <div className="preview-devices">
                <button type="button" className={device==='mobile'?'active':''} onClick={()=>setDevice('mobile')}>Mobile</button>
                <button type="button" className={device==='desktop'?'active':''} onClick={()=>setDevice('desktop')}>Desktop</button>
              </div>
            </div>
            <div className={'preview-stage '+device}>
              {loading&&<div className="preview-loading" role="status">Memperbarui preview...</div>}
              {error&&<div className="preview-error" role="alert">{error}</div>}
              {html&&!error&&<iframe key={template+'-'+refresh} title="Preview website pelanggan" srcDoc={html} sandbox="allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox" allow="autoplay; encrypted-media; fullscreen" />}
            </div>
            <div className="preview-bottom">
              <button type="button" onClick={()=>setRefresh(v=>v+1)}>Ulangi Preview</button>
              <span>{uploading?'Mengunggah file...':saving?'Menyimpan...':hasChanges?'Belum disimpan':published?'Dipublikasikan':'Draft tersimpan'}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
