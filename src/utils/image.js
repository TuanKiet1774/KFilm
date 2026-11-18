import { DEFAULT_CDN_IMAGE } from './constants';

export function getImageUrl(path, cdnDomain = DEFAULT_CDN_IMAGE) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  const cleanDomain = cdnDomain.replace(/\/$/, '');
  return `${cleanDomain}/${cleanPath}`;
}
