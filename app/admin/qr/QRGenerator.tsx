'use client';

import {useEffect,useId,useRef,useState} from 'react';
import {QRCodeSVG} from 'qrcode.react';

type Gift={id:string;slug:string;recipient:string};
const presets=[
  {name:'Red Love',ink:'#10080d',paper:'#ff593b'},
  {name:'Sweet Pink',ink:'#47152c',paper:'#ffb8d4'},
  {name:'Vintage',ink:'#521421',paper:'#fff0d5'},
  {name:'Ocean',ink:'#10294f',paper:'#a9dcff'},
  {name:'Classic',ink:'#101010',paper:'#ffffff'}
];

function luminance(hex:string){
  const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4));
  return c[0]*0.2126+c[1]*0.7152+c[2]*0.0722;
}

function random(x:number,y:number){
  const n=Math.sin(x*127.1+y*311.7+17)*43758.5453;
  return n-Math.floor(n);
}

const decoration=Array.from({length:40*40},(_,i)=>{
  const x=i%40,y=Math.floor(i/40);
  const filled=random(x,y)>.63||((x+y)%7===0&&random(x,y)>.25);
  if(!filled)return '';
  const w=random(x+3,y)>.78?60:30;
  const h=random(x,y+4)>.87?60:30;
  return `M${x*30} ${y*30}h${w}v${h}h-${w}Z`;
}).join('');

const heart='M600 1135 L143 678 C-28 506 12 244 177 132 C327 30 487 80 600 210 C713 80 873 30 1023 132 C1188 244 1228 506 1057 678 Z';

function normalize(value:string){
  try{
    const url=new URL(value.trim());
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.href.length>500)return '';
    return url.href;
  }catch{return '';}
}

export default function QRGenerator({gifts}:{gifts:Gift[]}){
  const [origin,setOrigin]=useState('');
  const [link,setLink]=useState('');
  const [selected,setSelected]=useState('');
  const [ink,setInk]=useState(presets[0].ink);
  const [paper,setPaper]=useState(presets[0].paper);
  const [shape,setShape]=useState<'heart'|'square'>('heart');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const svg=useRef<SVGSVGElement>(null);
  const clipId='heart'+useId().replace(/[^a-zA-Z0-9]/g,'');
  const target=normalize(link);
  const contrast=(luminance(paper)+0.05)/(luminance(ink)+0.05);
  const readable=contrast>=4.5;
  const gift=gifts.find(g=>g.id===selected);
  const local=target?['localhost','127.0.0.1','[::1]'].includes(new URL(target).hostname):false;

  useEffect(()=>{
    const base=window.location.origin;
    setOrigin(base);
    const slug=new URLSearchParams(window.location.search).get('slug');
    const item=gifts.find(g=>g.slug===slug);
    if(item){setSelected(item.id);setLink(base+'/'+encodeURIComponent(item.slug));}
  },[gifts]);

  function choose(id:string){
    setSelected(id);setNotice('');
    const item=gifts.find(g=>g.id===id);
    setLink(item?origin+'/'+encodeURIComponent(item.slug):'');
  }

  async function download(){
    if(!svg.current||!target||!readable||busy)return;
    setBusy(true);setNotice('');
    let source='';
    try{
      const copy=svg.current.cloneNode(true) as SVGSVGElement;
      copy.setAttribute('width','2400');copy.setAttribute('height','2400');
      copy.removeAttribute('class');
      const xml=new XMLSerializer().serializeToString(copy);
      source=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml;charset=utf-8'}));
      const image=new Image();
      image.src=source;
      await image.decode();
      const canvas=document.createElement('canvas');
      canvas.width=2400;canvas.height=2400;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw new Error();
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(image,0,0,2400,2400);
      const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob)throw new Error();
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=url;a.download='rafi-studio-qr-'+(gift?.slug||shape)+'.png';
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),15000);
      setNotice('PNG siap diunduh. Tes scan sebelum dibagikan.');
    }catch{setNotice('Gagal membuat PNG. Silakan coba lagi.');}
    finally{if(source)URL.revokeObjectURL(source);setBusy(false);}
  }

  const qrSize=shape==='heart'?552:1080;
  const previewValue=target||origin||'https://example.com';

  return <div className="qr-layout">
    <section className="qr-settings admin-panel">
      <div className="qr-section">
        <h2><span>01</span> Link tujuan</h2>
        <label className="qr-field">Website pelanggan
          <select value={selected} onChange={e=>choose(e.target.value)}>
            <option value="">Masukkan link manual</option>
            {gifts.map(g=><option key={g.id} value={g.id}>{g.recipient} - /{g.slug}</option>)}
          </select>
        </label>
        <label className="qr-field">URL website
          <input type="url" value={link} maxLength={500} placeholder="https://domain.com/untuk-nadya" onChange={e=>{setLink(e.target.value);setSelected('');setNotice('')}}/>
        </label>
        {link&&!target&&<p className="qr-warning">Masukkan URL lengkap dengan https:// atau http://.</p>}
        {local&&<p className="qr-warning">Link ini masih lokal. Gunakan domain online agar bisa dibuka dari HP pelanggan.</p>}
      </div>
      <div className="qr-section">
        <h2><span>02</span> Bentuk QR</h2>
        <div className="qr-shapes">
          <button type="button" aria-pressed={shape==='heart'} onClick={()=>{setShape('heart');setNotice('')}}><b aria-hidden="true">&#9829;</b> Heart</button>
          <button type="button" aria-pressed={shape==='square'} onClick={()=>{setShape('square');setNotice('')}}><b aria-hidden="true">&#9638;</b> Classic</button>
        </div>
      </div>
      <div className="qr-section">
        <h2><span>03</span> Warna QR</h2>
        <div className="qr-presets">
          {presets.map(p=><button type="button" key={p.name} title={p.name} aria-label={p.name} aria-pressed={ink===p.ink&&paper===p.paper} onClick={()=>{setInk(p.ink);setPaper(p.paper);setNotice('')}}><span style={{background:`linear-gradient(135deg,${p.ink} 50%,${p.paper} 50%)`}}/></button>)}
        </div>
        <div className="qr-colors">
          <label>Warna QR<div><input type="color" value={ink} onChange={e=>{setInk(e.target.value);setNotice('')}}/><strong>{ink.toUpperCase()}</strong></div></label>
          <label>Warna dasar<div><input type="color" value={paper} onChange={e=>{setPaper(e.target.value);setNotice('')}}/><strong>{paper.toUpperCase()}</strong></div></label>
        </div>
        {!readable&&<p className="qr-warning">Gunakan warna QR yang lebih gelap dan warna dasar yang lebih terang.</p>}
      </div>
    </section>
    <section className="qr-output admin-panel">
      <div className="qr-output-heading"><h2>Live Preview</h2><span>{target?'Aktif':'Contoh'}</span></div>
      <div className="qr-art" style={{background:shape==='heart'?ink:paper}}>
        <svg ref={svg} xmlns="http://www.w3.org/2000/svg" className="qr-artwork" width="1200" height="1200" viewBox="0 0 1200 1200" role="img" aria-label="Pratinjau QR Code">
          <rect width="1200" height="1200" fill={shape==='heart'?ink:paper}/>
          {shape==='heart'&&<>
            <defs><clipPath id={clipId}><path d={heart}/></clipPath></defs>
            <g clipPath={'url(#'+clipId+')'}>
              <path d={heart} fill={paper}/>
              <path d={decoration} fill={ink} shapeRendering="crispEdges"/>
              <path d="M72 289H296V111M115 347H350V92M1128 289H904V111M1085 347H850V92M45 440H240V515H90M1155 440H960V515H1110" fill="none" stroke={ink} strokeWidth="28"/>
              <path d="M160 590H300V665H230M1040 590H900V665H970M455 893H520V960H588M745 893H680V960H612" fill="none" stroke={ink} strokeWidth="24"/>
            </g>
          </>}
          <g transform={shape==='heart'?'translate(324 244)':'translate(60 60)'}>
            <QRCodeSVG value={previewValue} size={qrSize} level="H" marginSize={4} fgColor={ink} bgColor={paper}/>
          </g>
        </svg>
      </div>
      <div className="qr-caption"><strong>{gift?.recipient||'QR Code'}</strong><small>{target||'Masukkan link untuk mengaktifkan QR'}</small></div>
      <button type="button" className="qr-download" disabled={!target||!readable||busy} onClick={download}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M6 9l6 6 6-6M4 16v5h16v-5"/></svg>
        {busy?'Menyiapkan PNG...':'Download PNG'}
      </button>
      <small className="qr-resolution">2400 x 2400 px &middot; PNG</small>
      <p className="qr-notice" role="status">{notice}</p>
    </section>
  </div>;
}
