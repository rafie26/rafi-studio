'use client';

import { useState, useRef } from 'react';
import { uploadMedia, mediaRules } from './media';
import './media.css';

type Props={
  photos:string[];
  setPhotos:(value:string[])=>void;
  music:string;
  setMusic:(value:string)=>void;
  maxPhotos:number;
  showMusic:boolean;
  disabled:boolean;
  onBusy:(value:boolean)=>void;
};

export default function MediaFields({photos,setPhotos,music,setMusic,maxPhotos,showMusic,disabled,onBusy}:Props){
  const [progress,setProgress]=useState('');
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [manual,setManual]=useState(false);
  const busy=useRef(false);
  const locked=disabled||Boolean(progress);
  const visible=photos.slice(0,maxPhotos);
  const remaining=maxPhotos-visible.length;

  async function upload(files:File[],kind:'photo'|'music',replace?:number){
    if(!files.length||busy.current||disabled)return;
    setError('');setMessage('');
    if(kind==='photo'&&replace===undefined&&files.length>remaining){
      setError('Kamu hanya bisa menambahkan '+remaining+' foto lagi.');return;
    }
    busy.current=true;onBusy(true);
    const next=[...photos];
    let completed=0;
    try{
      for(const file of files){
        setProgress('Mengunggah '+(completed+1)+' dari '+files.length+' file...');
        const path=await uploadMedia(file,kind);
        if(kind==='music')setMusic(path);
        else{
          if(replace!==undefined)next[replace]=path;
          else next.push(path);
          setPhotos([...next]);
        }
        completed++;
      }
      setMessage(completed+' file berhasil diunggah. Simpan perubahan untuk menerapkannya.');
    }catch(e){
      setError((completed?completed+' file berhasil diunggah. ':'')+(e instanceof Error?e.message:'Upload gagal.'));
    }finally{
      busy.current=false;onBusy(false);setProgress('');
    }
  }

  function picker(label:string,kind:'photo'|'music',index?:number){
    return <label className={'media-picker'+(locked?' disabled':'')}>
      <span>{label}</span>
      <input type="file" aria-label={label} disabled={locked} accept={mediaRules[kind].accept} multiple={kind==='photo'&&index===undefined} onChange={e=>{
        const files=Array.from(e.currentTarget.files||[]);
        e.currentTarget.value='';
        void upload(files,kind,index);
      }}/>
    </label>;
  }

  return <section className="editor-card media-card">
    <div className="media-heading"><h2>Foto Kenangan</h2><span>{visible.length}/{maxPhotos}</span></div>
    <p>JPG, PNG, atau WebP. Maksimal 5 MB per foto.</p>
    {remaining>0&&<div className="media-drop">
      <strong>Pilih foto dari perangkat</strong>
      <small>Bisa pilih beberapa foto sekaligus</small>
      {picker('+ Unggah Foto','photo')}
      <button type="button" disabled={locked} className="media-link" onClick={()=>{setPhotos([...photos,'']);setMessage('')}}>Tambah lewat URL</button>
    </div>}
    <div className="media-list">
      {visible.map((photo,i)=><div className="media-item" key={i}>
        <div className="media-number">{i+1}</div>
        <div className="media-detail">
          {photo.startsWith('storage://')?<><strong>Foto {i+1}</strong><small>Tersimpan di Storage</small></>:<input type="url" value={photo} aria-label={'URL foto '+(i+1)} placeholder="https://..." disabled={locked} maxLength={2048} onChange={e=>{const next=[...photos];next[i]=e.target.value;setPhotos(next)}}/>}
        </div>
        <div className="media-actions">
          {picker('Ganti','photo',i)}
          <button type="button" aria-label={'Hapus foto '+(i+1)} disabled={locked} onClick={()=>{setPhotos(photos.filter((_,j)=>j!==i));setMessage('')}}>Hapus</button>
        </div>
      </div>)}
    </div>
    {showMusic&&<div className="media-music">
      <h2>Musik Latar</h2>
      <p>File MP3 maksimal 10 MB.</p>
      <div className="media-music-controls">
        {picker(music?'Ganti MP3':'+ Unggah MP3','music')}
        {!music&&<button type="button" className="media-link" disabled={locked} onClick={()=>setManual(!manual)}>{manual?'Tutup URL':'Gunakan URL'}</button>}
      </div>
      {music.startsWith('storage://')?<div className="media-item"><div className="media-detail"><strong>Musik MP3</strong><small>Tersimpan di Storage</small></div><div className="media-actions"><button type="button" disabled={locked} onClick={()=>{setMusic('');setMessage('')}}>Hapus</button></div></div>:(manual||music)?<input type="url" aria-label="URL musik MP3" value={music} disabled={locked} maxLength={2048} placeholder="https://..." onChange={e=>setMusic(e.target.value)}/>:null}
    </div>}
    <div aria-live="polite">
      {progress&&<div className="media-progress"><span className="media-spinner"/>{progress}</div>}
      {message&&<div className="media-success">{message}</div>}
      {error&&<div className="media-error" role="alert">{error}</div>}
    </div>
  </section>;
}
