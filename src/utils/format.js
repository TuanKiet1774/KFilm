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
