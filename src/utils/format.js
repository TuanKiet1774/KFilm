/**
 * Định dạng hiển thị số tập phim:
 * - Chuyển "Tập 16" thành "16 Tập"
 * - Chuyển "Hoàn Tất (8/8)" thành "8 Tập" (không hiển thị chữ Hoàn Tất)
 * - Chuyển "Hoàn Tất (23/23)" thành "23 Tập"
 * - Giữ "Full HD" đối với phim lẻ
 */
export function formatEpisode(episodeCurrent, episodeTotal) {
  if (!episodeCurrent && !episodeTotal) return 'Đang cập nhật';

  const str = (episodeCurrent || '').trim();

  // 1. Dạng "Hoàn Tất (8/8)" hoặc "Hoàn tất (23/23)"
  const completedMatch = str.match(/Hoàn\s*Tất[^\d]*(\d+)(?:\/\d+)?[^\d]*/i);
  if (completedMatch) {
    return `${parseInt(completedMatch[1], 10)} Tập`;
  }

  // 2. Dạng phân số "8/8" hoặc "23/23"
  const fracMatch = str.match(/(\d+)\/\d+/);
  if (fracMatch) {
    return `${parseInt(fracMatch[1], 10)} Tập`;
  }

  // 3. Dạng "Tập 16" hoặc "Tập 05" -> chuyển thành "16 Tập", "5 Tập"
  const tapMatch = str.match(/Tập\s*(\d+)/i);
  if (tapMatch) {
    return `${parseInt(tapMatch[1], 10)} Tập`;
  }

  // 4. Dạng số thuần túy ví dụ "16" -> "16 Tập"
  const numOnly = str.match(/^(\d+)$/);
  if (numOnly) {
    return `${parseInt(numOnly[1], 10)} Tập`;
  }

  // 5. Dạng đã có sẵn số đứng trước "16 Tập" -> chuẩn hóa lại
  const reverseMatch = str.match(/(\d+)\s*Tập/i);
  if (reverseMatch) {
    return `${parseInt(reverseMatch[1], 10)} Tập`;
  }

  // 6. Nếu có chữ "Hoàn Tất" mà không có số trong chuỗi, lấy từ episodeTotal
  if (/Hoàn\s*Tất/i.test(str)) {
    if (episodeTotal && /\d+/.test(episodeTotal)) {
      const num = episodeTotal.match(/\d+/)[0];
      return `${parseInt(num, 10)} Tập`;
    }
    return 'Trọn Bộ';
  }

  // 7. Phim lẻ "Full" hoặc "Full HD"
  if (/full/i.test(str)) {
    return 'Full HD';
  }

  return str || (episodeTotal ? `${episodeTotal} Tập` : 'Đang cập nhật');
}
