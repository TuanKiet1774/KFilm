export function formatEpisode(episodeCurrent, episodeTotal) {
  if (!episodeCurrent && !episodeTotal) return 'Đang cập nhật';

  const str = (episodeCurrent || '').trim();
  const completedMatch = str.match(/Hoàn\s*Tất[^\d]*(\d+)(?:\/\d+)?[^\d]*/i);
  if (completedMatch) {
    return `${parseInt(completedMatch[1], 10)} Tập`;
  }
  const fracMatch = str.match(/(\d+)\/\d+/);
  if (fracMatch) {
    return `${parseInt(fracMatch[1], 10)} Tập`;
  }
  const tapMatch = str.match(/Tập\s*(\d+)/i);
  if (tapMatch) {
    return `${parseInt(tapMatch[1], 10)} Tập`;
  }
  const numOnly = str.match(/^(\d+)$/);
  if (numOnly) {
    return `${parseInt(numOnly[1], 10)} Tập`;
  }
  const reverseMatch = str.match(/(\d+)\s*Tập/i);
  if (reverseMatch) {
    return `${parseInt(reverseMatch[1], 10)} Tập`;
  }
  if (/Hoàn\s*Tất/i.test(str)) {
    if (episodeTotal && /\d+/.test(episodeTotal)) {
      const num = episodeTotal.match(/\d+/)[0];
      return `${parseInt(num, 10)} Tập`;
    }
    return 'Trọn Bộ';
  }
  if (/full/i.test(str)) {
    return 'Full HD';
  }

  return str || (episodeTotal ? `${episodeTotal} Tập` : 'Đang cập nhật');
}

/**
 * Format thời gian xem gần nhất (tương đối)
 */
export function formatWatchedTime(timeStr) {
  if (!timeStr) return 'Gần đây';
  try {
    const d = new Date(timeStr);
    if (isNaN(d.getTime())) return 'Gần đây';

    const now = new Date();
    const diffMs = now - d;
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 1) return 'Vừa xong';
    if (diffMinutes < 60) return `${diffMinutes} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays === 1) return 'Hôm qua';
    if (diffDays < 7) return `${diffDays} ngày trước`;

    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return 'Gần đây';
  }
}

/**
 * Format ngày giờ chi tiết (vd: 27/11/2026 lúc 20:00)
 */
export function formatDateTime(dateStr) {
  if (!dateStr) return 'Chưa cập nhật';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} lúc ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return String(dateStr);
  }
}

/**
 * Format thời lượng giây thành MM:SS hoặc H:MM:SS cho trình phát video
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatVideoTime(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '00:00';
  const secs = Math.floor(totalSeconds);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (h > 0) {
    return `${h}:${pad(m)}:${pad(s)}`;
  }
  return `${pad(m)}:${pad(s)}`;
}

/**
 * Chuyển đổi URL YouTube (watch, youtu.be, embed) sang URL nhúng iframe
 * @param {string} url
 * @param {boolean} autoplay
 * @returns {string|null}
 */
export function getYouTubeEmbedUrl(url, autoplay = false) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  if (!match || match[2].length !== 11) return null;
  return `https://www.youtube.com/embed/${match[2]}${autoplay ? '?autoplay=1' : ''}`;
}
