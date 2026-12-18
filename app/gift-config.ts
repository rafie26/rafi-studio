export type GiftTemplate = 'confess-letter' | 'our-romantic-memories';

export type GiftData = {
  sender_name: string;
  recipient_name: string;
  content: Record<string, unknown>;
  photos: string[];
  music_url: string | null;
  anniversary_date: string | null;
};

export const giftLimits = {
  sender_name: 25,
  recipient_name: 25,
  pembuka: 150,
  catatanTitle: 35,
  catatanText: 80,
  kenangan: 180,
  pengakuan: 300,
  pertanyaan: 65,
  diterima: 180,
  ditolak: 180,
  letter: 600,
  momentLetter: 600,
  songTitle: 60,
  youtubeId: 11,
  confessPhotos: 4,
  anniversaryPhotos: 8
} as const;

function field(value: unknown, limit: number): string {
  return typeof value === 'string' ? Array.from(value.trim()).slice(0, limit).join('') : '';
}

function mediaUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

export function extractYoutubeId(value: unknown): string {
  if (typeof value !== 'string') return '';
  const input = value.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;
  try {
    const url = new URL(input);
    const host = url.hostname.replace(/^www\./, '');
    let id = '';
    if (host === 'youtu.be') id = url.pathname.split('/')[1] || '';
    if (['youtube.com','m.youtube.com','youtube-nocookie.com'].includes(host)) {
      id = url.searchParams.get('v') || url.pathname.split('/')[2] || '';
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : '';
  } catch {
    return '';
  }
}

export function buildGiftConfig(template: GiftTemplate, gift: GiftData) {
  const c = gift.content || {};
  const photos = Array.isArray(gift.photos) ? gift.photos.map(mediaUrl).filter(Boolean) : [];
  const recipient = field(gift.recipient_name, giftLimits.recipient_name);
  const sender = field(gift.sender_name, giftLimits.sender_name);

  if (template === 'confess-letter') {
    const notes = Array.isArray(c.catatan) ? c.catatan.slice(0,3).filter(Array.isArray).map(note => [field(note[0],giftLimits.catatanTitle),field(note[1],giftLimits.catatanText)]) : [];
    return {
      penerima: recipient,
      pengirim: sender,
      pembuka: field(c.pembuka,giftLimits.pembuka),
      catatan: notes,
      foto: photos.slice(0,giftLimits.confessPhotos),
      kenangan: field(c.kenangan,giftLimits.kenangan),
      pengakuan: field(c.pengakuan,giftLimits.pengakuan),
      pertanyaan: field(c.pertanyaan,giftLimits.pertanyaan),
      diterima: field(c.diterima,giftLimits.diterima),
      ditolak: field(c.ditolak,giftLimits.ditolak)
    };
  }

  const date = gift.anniversary_date || '';
  const formattedDate = date ? date.split('-').reverse().join('-') : '';
  const letter = field(c.letter,giftLimits.letter);
  return {
    recipient,
    sender,
    since: date ? date + 'T00:00:00+07:00' : '',
    anniversaryDate: formattedDate,
    photos: photos.slice(0,giftLimits.anniversaryPhotos),
    songPhotos: photos.slice(0,3),
    music: mediaUrl(gift.music_url),
    youtubeId: extractYoutubeId(c.youtubeId),
    songTitle: field(c.songTitle,giftLimits.songTitle),
    letter,
    momentLetter: field(c.momentLetter,giftLimits.momentLetter) || letter
  };
}
