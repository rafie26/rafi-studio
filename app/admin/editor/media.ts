import { createBrowserClient } from '@supabase/ssr';

export type MediaKind = 'photo' | 'music';

const formats: Record<string,string> = {
  'image/jpeg':'jpg',
  'image/png':'png',
  'image/webp':'webp',
  'audio/mpeg':'mp3'
};

export const mediaRules = {
  photo:{bucket:'gift-photos',max:5*1024*1024,accept:'image/jpeg,image/png,image/webp'},
  music:{bucket:'gift-music',max:10*1024*1024,accept:'audio/mpeg'}
} as const;

async function checkSignature(file:File){
  const bytes=new Uint8Array(await file.slice(0,16).arrayBuffer());
  const matches=(signature:number[],offset=0)=>signature.every((n,i)=>bytes[offset+i]===n);
  switch(file.type){
    case 'image/jpeg':return matches([255,216,255]);
    case 'image/png':return matches([137,80,78,71,13,10,26,10]);
    case 'image/webp':return matches([82,73,70,70])&&matches([87,69,66,80],8);
    case 'audio/mpeg':return matches([73,68,51])||(bytes[0]===255&&(bytes[1]&224)===224&&(bytes[1]&6)===2);
    default:return false;
  }
}

export async function uploadMedia(file:File,kind:MediaKind):Promise<string>{
  const rule=mediaRules[kind];
  if(!file.size)throw new Error('File kosong.');
  if(file.size>rule.max)throw new Error(kind==='photo'?'Ukuran foto maksimal 5 MB.':'Ukuran musik maksimal 10 MB.');
  if(!rule.accept.split(',').includes(file.type))throw new Error(kind==='photo'?'Gunakan JPG, PNG, atau WebP.':'Gunakan file MP3.');
  if(!await checkSignature(file))throw new Error('Isi file tidak sesuai dengan formatnya.');
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key)throw new Error('Konfigurasi Supabase belum tersedia.');
  const supabase=createBrowserClient(url,key);
  const {data,error:authError}=await supabase.auth.getUser();
  if(authError||!data.user)throw new Error('Sesi login berakhir. Silakan login kembali.');
  const path=data.user.id+'/'+crypto.randomUUID()+'.'+formats[file.type];
  const {error}=await supabase.storage.from(rule.bucket).upload(path,file,{
    contentType:file.type,
    cacheControl:'3600',
    upsert:false
  });
  if(error){
    if(error.message.toLowerCase().includes('bucket'))throw new Error('Bucket '+rule.bucket+' belum tersedia.');
    if(error.message.toLowerCase().includes('policy'))throw new Error('Izin upload Storage belum dikonfigurasi.');
    throw new Error('Upload gagal. Periksa koneksi dan izin Storage.');
  }
  return 'storage://'+rule.bucket+'/'+path;
}
