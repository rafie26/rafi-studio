let momentTyping;
function startMoment() {
    clearTimeout(momentTyping);
    const name = document.getElementById('momentName');
    const photo = document.getElementById('momentPhoto');
    const output = document.getElementById('momentLetter');
    name.textContent = settings.recipient || 'My Love';
    photo.onerror = function() { this.onerror = null; this.src = fallbackPhoto; };
    photo.src = settings.photos[0] || fallbackPhoto;
    const message = String(settings.momentLetter || settings.letter || '');
    output.textContent = '';
    output.scrollTop = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { output.textContent = message; return; }
    const characters = Array.from(message);
    let index = 0;
    function typeNext() {
        if (!document.getElementById('time').classList.contains('active')) return;
        output.textContent = characters.slice(0, ++index).join('');
        output.scrollTop = output.scrollHeight;
        if (index < characters.length) momentTyping = setTimeout(typeNext, 28);
    }
    momentTyping = setTimeout(typeNext, 900);
}
function toggleMomentMusic() {
    const label = document.getElementById('momentPlayLabel');
    if (!settings.music) { label.textContent = 'Musik belum tersedia'; return; }
    if (audio.paused) audio.play().catch(() => { label.textContent = 'Musik gagal diputar'; });
    else audio.pause();
}
function syncMomentMusic() {
    const label = document.getElementById('momentPlayLabel');
    if (label) label.textContent = audio.paused ? 'Play Musik' : 'Pause Musik';
}
audio.addEventListener('play', syncMomentMusic);
audio.addEventListener('pause', syncMomentMusic);
audio.addEventListener('ended', syncMomentMusic);
const originalMomentGo = window.go;
window.go = function(id) {
    clearTimeout(momentTyping);
    originalMomentGo(id);
    if (id === 'time') { startMoment(); syncMomentMusic(); }
};
