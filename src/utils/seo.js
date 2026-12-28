import { useEffect } from 'react';

export const DEFAULT_TITLE = "K'Film - Xem Phim Online Hay Miễn Phí, Phim Mới Cập Nhật";
export const DEFAULT_DESCRIPTION =
  "K'Film - Nền tảng xem phim trực tuyến miễn phí với kho phim đa dạng: phim lẻ, phim bộ, hoạt hình anime chất lượng cao Full HD, vietsub và thuyết minh nhanh nhất.";
export const DEFAULT_KEYWORDS =
  'xem phim, phim online, phim hay, phim moi, phim bo, phim le, hoat hinh, anime, kfilm, xem phim mien phi';
export const DEFAULT_IMAGE = 'https://i.postimg.cc/prjyNvgt/kfilm.jpg';
export const SITE_NAME = "K'Film";

/**
 * Cập nhật hoặc tạo mới một thẻ meta/link trong <head>
 */
function updateTag(selector, attrName, attrValue, content) {
  if (typeof document === 'undefined') return;

  let element = document.querySelector(selector);
  if (!element) {
    element = document.createElement(selector.startsWith('link') ? 'link' : 'meta');
    if (attrName && attrValue) {
      element.setAttribute(attrName, attrValue);
    }
    document.head.appendChild(element);
  }

  if (content !== undefined && content !== null) {
    if (element.tagName.toLowerCase() === 'link') {
      element.setAttribute('href', content);
    } else {
      element.setAttribute('content', content);
    }
  }
}

const JSON_LD_SCRIPT_ID = 'kfilm-json-ld';

function updateJsonLd(jsonLd) {
  if (typeof document === 'undefined') return;
  let script = document.getElementById(JSON_LD_SCRIPT_ID);

  if (!jsonLd) {
    if (script) script.remove();
    return;
  }

  if (!script) {
    script = document.createElement('script');
    script.id = JSON_LD_SCRIPT_ID;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(jsonLd);
}

/**
 * Custom Hook useSEO: Quản lý động document.title, Meta Tags, Open Graph, Twitter Cards & Schema.org JSON-LD (GEO/SEO)
 * @param {Object} seoConfig
 * @param {string} [seoConfig.title] - Tiêu đề trang (tự động gắn kèm "| K'Film" nếu chưa có)
 * @param {string} [seoConfig.description] - Đoạn văn bản mô tả ngắn chuẩn SEO
 * @param {string} [seoConfig.keywords] - Danh sách từ khóa
 * @param {string} [seoConfig.image] - URL ảnh thumbnail / poster phim
 * @param {string} [seoConfig.url] - URL canonical của trang
 * @param {string} [seoConfig.type] - Kiểu dữ liệu Open Graph ('website', 'video.movie', ...)
 * @param {Object|Array|null} [seoConfig.jsonLd] - Dữ liệu có cấu trúc Schema.org JSON-LD
 */
export function useSEO({
  title,
  description = DEFAULT_DESCRIPTION,
  keywords = DEFAULT_KEYWORDS,
  image = DEFAULT_IMAGE,
  url,
  type = 'website',
  jsonLd = null,
} = {}) {
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    // 1. Cập nhật Document Title
    const formattedTitle = title
      ? (title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`)
      : DEFAULT_TITLE;
    document.title = formattedTitle;

    // 2. Thẻ Meta tiêu chuẩn
    updateTag('meta[name="description"]', 'name', 'description', description);
    updateTag('meta[name="title"]', 'name', 'title', formattedTitle);
    if (keywords) {
      updateTag('meta[name="keywords"]', 'name', 'keywords', keywords);
    }

    const finalImage = image || DEFAULT_IMAGE;
    if (finalImage) {
      updateTag('meta[name="image"]', 'name', 'image', finalImage);
      updateTag('link[rel="image_src"]', 'rel', 'image_src', finalImage);
    }

    // 3. Open Graph Tags
    updateTag('meta[property="og:title"]', 'property', 'og:title', formattedTitle);
    updateTag('meta[property="og:description"]', 'property', 'og:description', description);
    updateTag('meta[property="og:type"]', 'property', 'og:type', type);
    updateTag('meta[property="og:site_name"]', 'property', 'og:site_name', SITE_NAME);

    if (finalImage) {
      updateTag('meta[property="og:image"]', 'property', 'og:image', finalImage);
      updateTag('meta[property="og:image:secure_url"]', 'property', 'og:image:secure_url', finalImage);
      updateTag('meta[property="og:image:type"]', 'property', 'og:image:type', 'image/jpeg');
    }

    const currentUrl = url || (typeof window !== 'undefined' ? window.location.href : '');
    if (currentUrl) {
      updateTag('meta[property="og:url"]', 'property', 'og:url', currentUrl);
      updateTag('link[rel="canonical"]', 'rel', 'canonical', currentUrl);
    }

    // 4. Twitter Cards
    updateTag('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    updateTag('meta[name="twitter:title"]', 'name', 'twitter:title', formattedTitle);
    updateTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    if (finalImage) {
      updateTag('meta[name="twitter:image"]', 'name', 'twitter:image', finalImage);
    }

    // 5. Schema.org JSON-LD cho SEO & GEO (AI Search)
    updateJsonLd(serializedJsonLd ? JSON.parse(serializedJsonLd) : null);

    return () => {
      updateJsonLd(null);
    };
  }, [title, description, keywords, image, url, type, serializedJsonLd]);
}
