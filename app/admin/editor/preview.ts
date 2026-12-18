'use server';

import { requireOwner } from '../../supabase-server';
import { renderGiftHtml } from '../../gift-renderer';
import { resolveGiftMedia, validGiftMedia } from '../../gift-media';
import { giftLimits, resolveVideoSource, type GiftData, type GiftTemplate } from '../../gift-config';

export async function previewGift(template: GiftTemplate, gift: GiftData) {
  const { supabase, profile } = await requireOwner();

  if (!['confess-letter', 'our-romantic-memories'].includes(template)) {
    return { error: 'Template tidak tersedia.', html: '' };
  }

  if (!gift || typeof gift !== 'object') {
    return { error: 'Data tidak valid.', html: '' };
  }

  const content = gift.content || {};
  const isConfess = template === 'confess-letter';

  const fields: [string, unknown, number][] = [
    ['Nama pengirim', gift.sender_name, giftLimits.sender_name],
    ['Nama penerima', gift.recipient_name, giftLimits.recipient_name]
  ];

  if (isConfess) {
    fields.push(
      ['Pesan pembuka', content.pembuka, giftLimits.pembuka],
      ['Kenangan', content.kenangan, giftLimits.kenangan],
      ['Pengakuan', content.pengakuan, giftLimits.pengakuan],
      ['Pertanyaan', content.pertanyaan, giftLimits.pertanyaan],
      ['Pesan diterima', content.diterima, giftLimits.diterima],
      ['Pesan ditolak', content.ditolak, giftLimits.ditolak]
    );

    if (content.catatan !== undefined) {
      if (!Array.isArray(content.catatan) || content.catatan.length > 3) {
        return { error: 'Maksimal tiga catatan.', html: '' };
      }
      for (const note of content.catatan) {
        if (!Array.isArray(note) || note.length !== 2) {
          return { error: 'Format catatan tidak valid.', html: '' };
        }
        fields.push(['Judul catatan', note[0], giftLimits.catatanTitle]);
        fields.push(['Isi catatan', note[1], giftLimits.catatanText]);
      }
    }
  } else {
    fields.push(
      ['Surat anniversary', content.letter, giftLimits.letter],

      ['Judul lagu', content.songTitle, giftLimits.songTitle]
    );
    if (content.momentLetter != null && typeof content.momentLetter !== 'string') {
      return { error: 'Format pesan Moment tidak valid.', html: '' };
    }
    const videoInput = content.videoUrl ?? content.youtubeId;
    if (videoInput !== undefined && videoInput !== null && typeof videoInput !== 'string') {
      return { error: 'Format link video tidak valid.', html: '' };
    }
    if (typeof videoInput === 'string' && videoInput.trim() && !resolveVideoSource(videoInput)) {
      return { error: 'Masukkan link video HTTP atau HTTPS yang valid, maksimal 2048 karakter.', html: '' };
    }
  }

  for (const [label, value, limit] of fields) {
    if (value === undefined || value === null) continue;
    if (typeof value !== 'string' || Array.from(value).length > limit) {
      return { error: label + ' maksimal ' + limit + ' karakter.', html: '' };
    }
  }

  const maxPhotos = isConfess ? giftLimits.confessPhotos : giftLimits.anniversaryPhotos;
  if (!Array.isArray(gift.photos) || gift.photos.length > maxPhotos) {
    return { error: 'Maksimal ' + maxPhotos + ' foto.', html: '' };
  }

  if (gift.photos.some(photo => !validGiftMedia(photo, 'photo', profile.id))) {
    return { error: 'Foto tidak valid atau tidak memiliki izin akses.', html: '' };
  }
  if (gift.music_url && !validGiftMedia(gift.music_url, 'music', profile.id)) {
    return { error: 'Musik tidak valid atau tidak memiliki izin akses.', html: '' };
  }

  try {
    const resolvedGift = await resolveGiftMedia(gift, supabase);
    const html = await renderGiftHtml(template, resolvedGift);
    return { html, error: '' };
  } catch {
    return { error: 'Preview gagal dimuat. Silakan coba lagi.', html: '' };
  }
}
