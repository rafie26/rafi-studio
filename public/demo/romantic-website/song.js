function startSongPage() {
    const photos = document.querySelectorAll('.song-photo');
    photos.forEach((img, i) => {
        img.onerror = function() { this.onerror = null; this.src = fallbackPhoto; };
        img.src = settings.songPhotos?.[i] || settings.photos[i] || fallbackPhoto;
    });
    const container = document.getElementById('songVideo');
    const videoId = String(settings.youtubeId || '').trim();
    container.replaceChildren();
    if (/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        const iframe = document.createElement('iframe');
        iframe.src = 'https://www.youtube-nocookie.com/embed/' + videoId;
        iframe.title = settings.songTitle || 'Our Song';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        container.appendChild(iframe);
    } else {
        const placeholder = document.createElement('div');
        placeholder.className = 'song-video-placeholder';
        const title = document.createElement('strong');
        title.textContent = settings.songTitle || 'Our Song';
        const hint = document.createElement('span');
        hint.textContent = 'Video musik belum ditambahkan';
        placeholder.append(title, hint);
        container.appendChild(placeholder);
    }
}
const originalSongGo = window.go;
window.go = function(id) {
    originalSongGo(id);
    if (id === 'music') startSongPage();
    else document.getElementById('songVideo')?.replaceChildren();
};
