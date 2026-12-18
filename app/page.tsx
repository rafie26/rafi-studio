'use client';
import {useState,useEffect} from 'react';
import {createClient} from '@supabase/supabase-js';
const categories=['Confess','Birthday','Anniversary','Love Letter','Apology','Surprise Gift'];
type Product = {
  id: string;
  category: string;
  name: string;
  description: string | null;
  price: number;
  cover_url: string | null;
  demo_url: string | null;
};

function useCatalog(){
  const [products,setProducts]=useState<Product[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let active=true;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),15000);
    async function loadProducts(){
      setLoading(true);
      setError(false);
      try{
        const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
        const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
        if(!url||!key)throw new Error('Konfigurasi Supabase belum tersedia');
        const supabase=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
        const {data,error}=await supabase.from('templates').select('id,category,name,description,price,cover_url,demo_url').eq('is_active',true).order('price',{ascending:true}).order('name',{ascending:true}).abortSignal(controller.signal);
        if(error)throw error;
        if(active)setProducts(data??[]);
      }catch{
        if(active)setError(true);
      }finally{
        clearTimeout(timer);
        if(active)setLoading(false);
      }
    }
    loadProducts();
    return ()=>{active=false;clearTimeout(timer);controller.abort()};
  },[retry]);
  return {products,loading,error,reload:()=>setRetry(v=>v+1)};
}
const paths=['M3 5h18v14H3z M3 6l9 7 9-7','M3 13h18v8H3z M6 13V8h12v5 M8 8V4 M12 8V4 M16 8V4','M3 6h18v15H3z M3 10h18 M7 3v6 M17 3v6','M12 21L4 13C-2 5 8 1 12 8C16 1 26 5 20 13Z','M5 5l14 14 M5 19L19 5 M3 8l5-5 13 13-5 5z','M3 8h18v5H3z M5 13v8h14v-8 M12 8v13 M12 8C3 8 5 0 12 8C19 0 21 8 12 8'];
function Icon({i}:{i:number}){return <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={paths[i]}/></svg>}
function Art({name,cls=''}:{name:string,cls?:string}){return <img aria-hidden="true" alt="" className={cls} src={'/assets/'+name+'.webp'}/>}
export default function Home(){const {products,loading,error,reload}=useCatalog();const [cat,setCat]=useState('Confess');const [menu,setMenu]=useState(false); const [order,setOrder]=useState(false);const [selectedProduct,setSelectedProduct]=useState('');const filteredProducts=products.filter(product=>product.category===cat);return <><header><nav className="wrap nav"><a className="logo" href="#beranda">rafi studio<span>.</span></a><button className="mobile" onClick={()=>setMenu(!menu)} aria-expanded={menu}>Menu</button><div className={'links '+(menu?'open':'')}><a href="#beranda">Beranda</a><a href="#katalog">Katalog</a><a href="#cara-pesan">Cara Pesan</a><a href="#faq">FAQ</a></div><a className="button contact" href="#kontak">Hubungi Kami</a></nav></header><main id="beranda"><div className="decor" aria-hidden="true"><Art name="left-floral" cls="corner top"/><Art name="right-floral" cls="corner right"/>{Array.from({length:9},(_,i)=><img key={i} src={'/assets/petal'+(i%2?'2':'')+'.webp'} alt="" className="petal" style={{left:`${(i*31+7)%100}%`,animationDelay:`-${i*2.7}s`,animationDuration:`${17+i%4*3}s`,width:24+i%3*9}}/>)}</div><section className="hero wrap"><div className="copy"><span className="eyebrow">✧ Digital Gift Website</span><h1>Kado Digital<br/>untuk Momen<br/><em>Spesialmu.</em></h1><p>Buat seseorang tersenyum dengan website kado yang personal, estetik, dan penuh makna.</p><div className="actions"><a className="button" href="#katalog">Jelajahi Katalog →</a><a className="button outline" href="#cara-pesan">Cara Pesan</a></div></div><div className="hero-art"><Art name="cloud" cls="cloud"/><Art name="ribbon" cls="ribbon"/><Art name="envelope" cls="envelope"/><Art name="lavender" cls="sprig"/><Art name="pink-flower" cls="pink"/></div></section><section className="wrap benefits">{[['✧','Desain Estetik','Modern & menarik'],['☷','Bisa Dipersonalisasi','Pesan, foto, dan musik'],['↗','Link Unik','Untuk momenmu'],['♡','Dibuat Personal','Sesuai ceritamu']].map(([symbol,t,d])=><div key={t}><span>{symbol}</span><div><b>{t}</b><small>{d}</small></div></div>)}</section><section className="wrap section" id="katalog"><h2>Pilih Kategori Hadiah</h2><p>Temukan template yang sesuai dengan momen spesialmu.</p><div className="categories">{categories.map((c,i)=><button key={c} className={cat===c?'selected':''} onClick={()=>setCat(c)} aria-pressed={cat===c}><Icon i={i}/><b>{c}</b></button>)}</div><div className="catalog-title"><h2>Katalog Template</h2><span>{loading?'Memuat...':error?'':filteredProducts.length?`${filteredProducts.length} desain`:'Segera hadir'}</span></div>{loading?<div className="empty" role="status">Memuat koleksi hadiah...</div>:error?<div className="empty" role="alert"><p>Katalog belum dapat dimuat.</p><button className="button" onClick={reload}>Coba Lagi</button></div>:filteredProducts.length?<div className="products">{filteredProducts.map(product=><article key={product.id}><img src={product.cover_url||'/assets/envelope.webp'} alt={product.name} loading="lazy"/><div className="product-body"><small>{product.category}</small><h3>{product.name}</h3><p>{product.description}</p><strong>Rp {product.price.toLocaleString('id-ID')}</strong><div className="actions">{product.demo_url&&/^\/demo\/[a-zA-Z0-9_\/-]+\.html$/.test(product.demo_url)&&<a className="button outline" href={product.demo_url}>Lihat Demo</a>}<button className="button" onClick={()=>{setSelectedProduct(product.name);setOrder(true)}}>Pesan Sekarang</button></div></div></article>)}</div>:<div className="empty">Koleksi {cat} sedang disiapkan.</div>}</section><section className="wrap section" id="cara-pesan"><h2>Cara Pemesanan</h2><p>Mudah dan cepat, cukup empat langkah.</p><div className="steps">{[['01','Pilih Template','Tentukan desain sesuai keinginanmu.'],['02','Kirim Data','Kirim pesan, nama, foto, dan kebutuhan lainnya.'],['03','Pembayaran','Selesaikan pembayaran sesuai kesepakatan.'],['04','Terima Link','Website kadomu siap dibagikan.']].map(([n,t,d])=><div key={n}><span>{n}</span><h3>{t}</h3><p>{d}</p></div>)}</div></section><section id="faq" className="wrap section faq"><h2>Pertanyaan Umum</h2><details><summary>Apakah pesan bisa diubah?</summary><p>Ya, konten dapat dipersonalisasi sesuai kebutuhan dan kapasitas desain.</p></details><details><summary>Apakah penerima harus mengunduh aplikasi?</summary><p>Tidak, penerima cukup membuka link website di browser.</p></details></section><section id="kontak" className="wrap closing"><h2>Mulai cerita spesialmu.</h2><p>Pilih template yang paling sesuai dengan perasaanmu.</p><button className="button" onClick={()=>{setSelectedProduct('');setOrder(true)}}>Hubungi Kami</button></section></main><footer><div className="wrap footer"><a className="logo" href="#beranda">rafi studio.</a><span>Kado kecil, kenangan besar.</span></div></footer>{order&&<div className="overlay" onClick={()=>setOrder(false)}><div role="dialog" aria-modal="true" aria-label="Pemesanan" className="dialog" onClick={e=>e.stopPropagation()}><button className="close" onClick={()=>setOrder(false)} aria-label="Tutup">×</button><h2>{selectedProduct?'Pesan '+selectedProduct:'Hubungi Rafi Studio'}</h2><p>Kontak WhatsApp owner belum dikonfigurasi. Hubungi pemilik studio untuk pemesanan.</p><button className="button" onClick={()=>setOrder(false)}>Tutup</button></div></div>}</>}
