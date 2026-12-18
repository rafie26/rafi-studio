import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { GiftData } from './gift-config';

const uuid='[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}';
const photoPattern=new RegExp('^storage://gift-photos/('+uuid+'/'+uuid+'\\.(?:jpg|png|webp))$');
const musicPattern=new RegExp('^storage://gift-music/('+uuid+'/'+uuid+'\\.mp3)$');

export function validGiftMedia(value:unknown,kind:'photo'|'music',ownerId?:string):boolean{
  if(typeof value!=='string'||!value||value.length>2048)return false;
  if(value.startsWith('storage://')){
    const match=(kind==='photo'?photoPattern:musicPattern).exec(value);
    return Boolean(match&&(!ownerId||match[1].startsWith(ownerId+'/')));
  }
  try{
    const url=new URL(value);
    return url.protocol==='https:'&&!url.username&&!url.password;
  }catch{return false;}
}

function storageServer(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SECRET_KEY;
  if(!url||!key)throw new Error('Private storage belum dikonfigurasi.');
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}

export async function resolveGiftMedia(gift:GiftData,ownerClient?:SupabaseClient):Promise<GiftData>{
  const photos=Array.isArray(gift.photos)?gift.photos.slice(0,8):[];
  const music=gift.music_url||null;
  let client=ownerClient;
  async function resolve(value:string,kind:'photo'|'music'){
    if(!validGiftMedia(value,kind))return '';
    if(!value.startsWith('storage://'))return value;
    const match=(kind==='photo'?photoPattern:musicPattern).exec(value);
    if(!match)return '';
    client=client||storageServer();
    const bucket=kind==='photo'?'gift-photos':'gift-music';
    const {data,error}=await client.storage.from(bucket).createSignedUrl(match[1],1800);
    if(error||!data?.signedUrl)throw new Error('Media privat tidak dapat dimuat.');
    return data.signedUrl;
  }
  const [resolvedPhotos,resolvedMusic]=await Promise.all([
    Promise.all(photos.map(photo=>resolve(photo,'photo'))),
    music?resolve(music,'music'):Promise.resolve(null)
  ]);
  return {...gift,photos:resolvedPhotos,music_url:resolvedMusic||null};
}
