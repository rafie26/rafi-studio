let disposeSong = () => {};
let youtubeApiPromise;

function loadYoutubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;
  youtubeApiPromise = new Promise((resolve,reject) => {
    const script = document.createElement('script');
    const timer = setTimeout(() => reject(new Error('YouTube timeout')),15000);
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      resolve(window.YT);
      if (typeof previous === 'function') previous();
    };
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => { clearTimeout(timer); reject(new Error('YouTube unavailable')); };
    document.head.appendChild(script);
  }).catch(error => { youtubeApiPromise = undefined; throw error; });
  return youtubeApiPromise;
}

function songSource() {
  const source = settings.videoSource;
  if (source && typeof source.url === 'string') {
    try {
      const url = new URL(source.url);
      if (!['https:','http:'].includes(url.protocol) || url.username || url.password) return null;
      if (source.type === 'external') return {type:'external',url:url.href};
      const embed = new URL(source.embed);
      const hosts = {youtube:'www.youtube-nocookie.com',drive:'drive.google.com',vimeo:'player.vimeo.com'};
      if (embed.protocol !== 'https:' || embed.username || embed.password) return null;
      if (source.type === 'video' && embed.href === url.href) return source;
      if (Object.prototype.hasOwnProperty.call(hosts,source.type) && embed.host === hosts[source.type]) return source;
      return {type:'external',url:url.href};
    } catch { return null; }
  }
  const id = String(settings.youtubeId || '').trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(id)) return {type:'youtube',id,url:'https://www.youtube.com/watch?v='+id,embed:'https://www.youtube-nocookie.com/embed/'+id};
  return null;
}

function startSongPage() {
  disposeSong();
  document.querySelectorAll('.song-photo').forEach((img,i) => {
    img.onerror = function(){ this.onerror = null; this.src = fallbackPhoto; };
    img.src = settings.songPhotos?.[i] || settings.photos?.[i] || fallbackPhoto;
  });
  const container = document.getElementById('songVideo');
  if (!container) return;
  container.replaceChildren();
  const source = songSource();
  const title = settings.songTitle || 'Our Song';
  let active = true;
  let player = null;
  let media = null;
  let frame = null;
  let outside = null;
  let failed = false;
  let onMessage = null;

  function release() {
    if (onMessage) window.removeEventListener('message',onMessage);
    if (player) { try { player.destroy(); } catch {} player = null; }
    if (media) {
      media.onerror = null;
      media.pause();
      media.removeAttribute('src');
      media.load();
      media = null;
    }
    if (frame) { frame.onerror = null; frame.remove(); frame = null; }
    if (outside) outside.remove();
    container.replaceChildren();
  }

  disposeSong = () => { active = false; release(); };

  function makeLink(label) {
    const link = document.createElement('a');
    link.className = 'song-external-link';
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    return link;
  }

  function placeholder(message) {
    if (!active || failed) return;
    failed = true;
    release();
    const box = document.createElement('div');
    box.className = 'song-video-placeholder';
    const heading = document.createElement('strong');
    heading.textContent = title;
    box.appendChild(heading);
    if (message) {
      const hint = document.createElement('span');
      hint.textContent = message;
      box.appendChild(hint);
    }
    if (source) box.appendChild(makeLink('Tonton Video'));
    container.appendChild(box);
  }

  if (!source) { placeholder('Video musik belum ditambahkan'); return; }
  if (source.type === 'external') { placeholder('Buka video di '+new URL(source.url).hostname); return; }

  outside = makeLink('Buka video di tab baru');
  outside.classList.add('song-open-original');
  container.after(outside);

  if (source.type === 'video') {
    media = document.createElement('video');
    media.controls = true;
    media.playsInline = true;
    media.preload = 'metadata';
    media.setAttribute('aria-label',title);
    media.onerror = () => placeholder('Video tidak dapat diputar di sini');
    media.src = source.embed;
    container.appendChild(media);
    return;
  }

  frame = document.createElement('iframe');
  frame.title = title;
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.onerror = () => placeholder('Buka video melalui sumber aslinya');
  const embed = new URL(source.embed);
  if (source.type === 'youtube') {
    embed.searchParams.set('enablejsapi','1');
    embed.searchParams.set('playsinline','1');
    embed.searchParams.set('rel','0');
    if (location.origin !== 'null') embed.searchParams.set('origin',location.origin);
  }
  if (source.type === 'vimeo') {
    onMessage = event => {
      if (!active || !frame || event.source !== frame.contentWindow || event.origin !== 'https://player.vimeo.com') return;
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data?.event === 'error') placeholder('Video tidak dapat diputar di sini');
      } catch {}
    };
    window.addEventListener('message',onMessage);
  }
  frame.src = embed.href;
  container.appendChild(frame);

  if (source.type === 'youtube') {
    loadYoutubeApi().then(YT => {
      if (!active || failed || !frame || !frame.isConnected) return;
      player = new YT.Player(frame,{
        events:{
          onError:() => placeholder('Tonton video ini langsung di YouTube')
        }
      });
    }).catch(() => {
      // The iframe and original link remain usable without the API.
    });
  }
}

const originalSongGo = window.go;
window.go = function(id) {
  if (id !== 'music') disposeSong();
  originalSongGo(id);
  if (id === 'music') startSongPage();
};
