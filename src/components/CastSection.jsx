import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import './css/CastSection.css';

const SMALL_SCREEN_QUERY = '(max-width: 768px)';

/**
 * Khu vực hiển thị thông tin Diễn viên (ảnh chân dung, tên thật, vai diễn) lấy từ TMDB
 * - Desktop: 8 thẻ / hàng, nhấn "Xem thêm" để tải thêm 8 thẻ
 * - Màn hình nhỏ (<= 768px): 4 thẻ / hàng, nhấn "Xem thêm" để tải thêm 4 thẻ
 */
export default function CastSection({
  tmdbCast = [],
  fallbackActors = [],
  loading = false,
}) {
  const [isSmallScreen, setIsSmallScreen] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(SMALL_SCREEN_QUERY).matches : false
  );
  const [extraCount, setExtraCount] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia(SMALL_SCREEN_QUERY);
    const handleChange = (e) => setIsSmallScreen(e.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const batchSize = isSmallScreen ? 4 : 8;

  // Chuẩn hóa danh sách hiển thị: ưu tiên dữ liệu giàu thông tin từ TMDB
  const items =
    tmdbCast.length > 0
      ? tmdbCast
      : fallbackActors.map((name, idx) => ({
          id: `fallback-${idx}-${name}`,
          name,
          character: '',
          profileUrl: '',
          tmdbUrl: '',
        }));

  if (!loading && items.length === 0) {
    return null;
  }

  const visibleCount = batchSize + extraCount;
  const displayedItems = items.slice(0, visibleCount);
  const canToggle = items.length > batchSize;
  const hasMore = items.length > visibleCount;

  const handleToggleMore = () => {
    if (hasMore) {
      setExtraCount((prev) => prev + batchSize);
    } else {
      setExtraCount(0);
    }
  };

  return (
    <section className="cast-section" aria-label="Diễn viên trong phim">
      <div className="cast-section-header">
        <div className="cast-section-title-wrap">
          <Users size={20} className="cast-section-icon" />
          <h3 className="cast-section-title">Diễn Viên</h3>
        </div>
      </div>

      <div className="cast-grid">
        {loading
          ? Array.from({ length: batchSize }).map((_, idx) => (
              <div key={`cast-sk-${idx}`} className="cast-card cast-skeleton">
                <div className="cast-avatar-wrap skeleton-box" />
                <div className="cast-info">
                  <div className="cast-sk-line name" />
                  <div className="cast-sk-line role" />
                </div>
              </div>
            ))
          : displayedItems.map((actor) => {
              const initial = (actor.name || 'A').trim().charAt(0).toUpperCase();
              const hasDetailPage = Boolean(
                actor.id && !String(actor.id).startsWith('fallback-')
              );
              const CardWrapper = hasDetailPage ? Link : 'div';
              const linkProps = hasDetailPage
                ? {
                    to: `/dien-vien/${actor.id}`,
                    state: {
                      actorName: actor.name,
                      profileUrl: actor.profileUrl,
                    },
                  }
                : {};

              return (
                <CardWrapper
                  key={actor.id || actor.name}
                  className={`cast-card ${hasDetailPage ? 'is-clickable' : ''}`}
                  {...linkProps}
                >
                  <div className="cast-avatar-wrap">
                    {actor.profileUrl ? (
                      <img
                        src={actor.profileUrl}
                        alt={actor.name}
                        className="cast-avatar-img"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          if (e.currentTarget.nextElementSibling) {
                            e.currentTarget.nextElementSibling.style.display = 'flex';
                          }
                        }}
                      />
                    ) : null}
                    <div
                      className="cast-avatar-fallback"
                      style={{ display: actor.profileUrl ? 'none' : 'flex' }}
                    >
                      <span>{initial}</span>
                    </div>
                  </div>

                  <div className="cast-info">
                    <span className="cast-name">{actor.name}</span>
                    {actor.character && (
                      <span className="cast-character" title={actor.character}>
                        {actor.character}
                      </span>
                    )}
                  </div>
                </CardWrapper>
              );
            })}
      </div>

      {!loading && canToggle && (
        <div className="cast-more-wrap">
          <button
            type="button"
            className="btn-cast-more"
            onClick={handleToggleMore}
          >
            <span>{hasMore ? 'Xem thêm' : 'Ẩn bớt'}</span>
          </button>
        </div>
      )}
    </section>
  );
}
