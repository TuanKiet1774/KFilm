import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Info,
  Film,
  Star,
  AlertCircle,
} from 'lucide-react';
import { tmdbService } from '../services/tmdbService';
import { useSEO } from '../utils/seo';
import './css/ActorDetail.css';

const CREDITS_BATCH = 10;

function formatDateVN(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function calculateAge(birthday, deathday) {
  if (!birthday) return null;
  const birth = new Date(birthday);
  if (Number.isNaN(birth.getTime())) return null;
  const end = deathday ? new Date(deathday) : new Date();
  if (Number.isNaN(end.getTime())) return null;

  let age = end.getFullYear() - birth.getFullYear();
  const m = end.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && end.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export default function ActorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const initialState = location.state || {};

  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [visibleCredits, setVisibleCredits] = useState(CREDITS_BATCH);
  const [expandBio, setExpandBio] = useState(false);
  const [showStickyTitle, setShowStickyTitle] = useState(false);
  const titleRef = useRef(null);

  useEffect(() => {
    let isCancelled = false;

    const loadPerson = async () => {
      setLoading(true);
      setError('');
      setVisibleCredits(CREDITS_BATCH);
      setExpandBio(false);

      const result = await tmdbService.getPersonDetail(id);
      if (isCancelled) return;

      if (!result.configured) {
        setError('Chưa cấu hình khóa kết nối dữ liệu diễn viên.');
        setPerson(null);
      } else if (!result.person) {
        setError('Không tìm thấy thông tin chi tiết của diễn viên này.');
        setPerson(null);
      } else {
        setPerson(result.person);
      }
      setLoading(false);
    };

    loadPerson();
    return () => {
      isCancelled = true;
    };
  }, [id]);

  const displayName = person?.name || initialState.actorName || 'Chi tiết diễn viên';
  const displayAvatar = person?.profileUrl || initialState.profileUrl || '';
  const initialChar = displayName.trim().charAt(0).toUpperCase();

  useSEO({
    title: `${displayName} - Diễn Viên`,
    description: person?.biography
      ? person.biography.slice(0, 160)
      : `Thông tin tiểu sử, ngày sinh, nơi sinh và danh sách phim đã tham gia của diễn viên ${displayName} tại K'Film.`,
    image: displayAvatar || undefined,
    type: 'profile',
    jsonLd: person
      ? {
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: person.name,
          alternateName: person.alsoKnownAs?.length > 0 ? person.alsoKnownAs : undefined,
          description: person.biography || undefined,
          image: displayAvatar || undefined,
          jobTitle: person.knownForDepartment || undefined,
          birthDate: person.birthday || undefined,
          birthPlace: person.placeOfBirth || undefined,
        }
      : null,
  });

  // Hiện tên diễn viên bên dưới ảnh khi người dùng lướt xuống qua tiêu đề chính
  useEffect(() => {
    const el = titleRef.current;
    if (!el || loading || !person) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyTitle(!entry.isIntersecting && entry.boundingClientRect.top < 85);
      },
      { rootMargin: '-76px 0px 0px 0px', threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [loading, person]);

  if (loading) {
    return (
      <div className="actor-detail-page">
        <div className="actor-container">
          <div className="actor-skeleton-nav skeleton-box" />
          <div className="actor-main-grid">
            <div className="actor-portrait-col">
              <div className="actor-portrait-card skeleton-box" />
            </div>

            <div className="actor-info-col">
              <div className="actor-sk-title skeleton-box" />

              <div className="actor-specs-card">
                <div className="actor-sk-heading skeleton-box" />
                <div className="actor-sk-specs-list">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={`sk-spec-${idx}`} className="actor-sk-spec-row">
                      <div className="actor-sk-spec-label skeleton-box" />
                      <div className="actor-sk-spec-value skeleton-box" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="actor-bio-section">
                <div className="actor-sk-heading short skeleton-box" />
                <div className="actor-sk-bio-lines">
                  <div className="actor-sk-line skeleton-box" />
                  <div className="actor-sk-line skeleton-box" />
                  <div className="actor-sk-line short skeleton-box" />
                </div>
              </div>

              <div className="actor-credits-section">
                <div className="actor-sk-heading skeleton-box" />
                <div className="actor-timeline">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={`sk-tl-${idx}`} className="actor-timeline-item">
                      <div className="actor-timeline-marker" aria-hidden="true">
                        <span className="actor-timeline-dot sk-dot" />
                      </div>
                      <div className="actor-timeline-card">
                        <div className="actor-timeline-poster-wrap skeleton-box" />
                        <div className="actor-timeline-info">
                          <div className="actor-sk-tl-badge skeleton-box" />
                          <div className="actor-sk-tl-name skeleton-box" />
                          <div className="actor-sk-tl-role skeleton-box" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !person) {
    return (
      <div className="actor-detail-page">
        <div className="actor-container">
          <div className="actor-error-box">
            <AlertCircle size={44} className="actor-error-icon" />
            <h2>Không thể tải thông tin diễn viên</h2>
            <p>{error || 'Dữ liệu diễn viên hiện không khả dụng.'}</p>
            <div className="actor-error-actions">
              <button type="button" className="actor-btn-back" onClick={() => navigate(-1)}>
                <ArrowLeft size={16} />
                <span>Quay lại</span>
              </button>
              <Link to="/" className="actor-btn-home">
                Về trang chủ
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const age = calculateAge(person.birthday, person.deathday);
  const bioText = person.biography || '';
  const isLongBio = bioText.length > 480;
  const displayedBio = isLongBio && !expandBio ? `${bioText.slice(0, 480).trim()}...` : bioText;
  const credits = person.credits || [];
  const shownCredits = credits.slice(0, visibleCredits);
  const hasMoreCredits = credits.length > visibleCredits;

  return (
    <div className="actor-detail-page">
      {displayAvatar && (
        <div
          className="actor-backdrop"
          style={{ backgroundImage: `url(${displayAvatar})` }}
          aria-hidden="true"
        >
          <div className="actor-backdrop-overlay" />
        </div>
      )}

      <div className="actor-container">
        <div className="actor-top-nav">
          <nav className="actor-breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Trang chủ</Link>
            <span className="breadcrumb-separator">/</span>
            <span>Diễn viên</span>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">{person.name}</span>
          </nav>
        </div>

        <div className="actor-main-grid">
          <div className="actor-portrait-col">
            <div className="actor-portrait-card">
              {displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt={person.name}
                  className="actor-portrait-img"
                />
              ) : (
                <div className="actor-portrait-fallback">
                  <span>{initialChar}</span>
                </div>
              )}
            </div>

            <div
              className={`actor-portrait-title ${showStickyTitle ? 'is-visible' : ''}`}
              aria-hidden={!showStickyTitle}
            >
              {person.name}
            </div>
          </div>

          <div className="actor-info-col">
            <h1 ref={titleRef} className="actor-title">
              {person.name}
            </h1>

            <div className="actor-specs-card">
              <h2 className="actor-section-title">
                <Info size={18} className="actor-section-title-icon" />
                <span>Thông Tin Chi Tiết Về Diễn Viên</span>
              </h2>
              <dl className="actor-specs-list">
                <div className="actor-spec-row">
                  <dt>Tên chính thức:</dt>
                  <dd>{person.name}</dd>
                </div>
                <div className="actor-spec-row">
                  <dt>Tên khác / nghệ danh:</dt>
                  <dd>
                    {person.alsoKnownAs?.length > 0
                      ? person.alsoKnownAs.join(', ')
                      : 'Đang cập nhật'}
                  </dd>
                </div>
                <div className="actor-spec-row">
                  <dt>Nghề nghiệp:</dt>
                  <dd>{person.knownForDepartment || 'Diễn xuất'}</dd>
                </div>
                <div className="actor-spec-row">
                  <dt>Giới tính:</dt>
                  <dd>{person.gender || 'Chưa rõ'}</dd>
                </div>
                <div className="actor-spec-row">
                  <dt>Ngày sinh:</dt>
                  <dd>
                    {person.birthday
                      ? `${formatDateVN(person.birthday)}${age !== null ? ` (${age} tuổi)` : ''}`
                      : 'Đang cập nhật'}
                  </dd>
                </div>
                {person.deathday && (
                  <div className="actor-spec-row">
                    <dt>Ngày mất:</dt>
                    <dd>{formatDateVN(person.deathday)}</dd>
                  </div>
                )}
                <div className="actor-spec-row">
                  <dt>Nơi sinh:</dt>
                  <dd>{person.placeOfBirth || 'Đang cập nhật'}</dd>
                </div>
                <div className="actor-spec-row">
                  <dt>Số phim tham gia:</dt>
                  <dd>{credits.length} tác phẩm</dd>
                </div>
              </dl>
            </div>

            <div className="actor-bio-section">
              <h2 className="actor-section-heading">Tiểu Sử</h2>
              {bioText ? (
                <>
                  <p className="actor-bio-text">{displayedBio}</p>
                  {isLongBio && (
                    <button
                      type="button"
                      className="actor-bio-toggle"
                      onClick={() => setExpandBio((prev) => !prev)}
                    >
                      {expandBio ? 'Thu gọn' : 'Đọc tiếp'}
                    </button>
                  )}
                </>
              ) : (
                <p className="actor-bio-empty">
                  Hiện chưa có thông tin tiểu sử chi tiết cho diễn viên này.
                </p>
              )}
            </div>

            <section className="actor-credits-section" aria-label="Phim đã tham gia">
              <div className="actor-credits-header">
                <div className="actor-credits-title-wrap">
                  <Film size={20} className="actor-credits-icon" />
                  <h2 className="actor-credits-title">
                    Phim Đã Tham Gia ({credits.length})
                  </h2>
                </div>
              </div>

              {credits.length === 0 ? (
                <p className="actor-credits-empty">Chưa có dữ liệu phim đã tham gia.</p>
              ) : (
                <>
                  <div className="actor-timeline">
                    {shownCredits.map((credit) => (
                      <div
                        key={`${credit.mediaType}-${credit.id}`}
                        className="actor-timeline-item"
                      >
                        <div className="actor-timeline-marker" aria-hidden="true">
                          <span className="actor-timeline-dot" />
                        </div>

                        <div className="actor-timeline-card">
                          <div className="actor-timeline-poster-wrap">
                            {credit.posterUrl ? (
                              <img
                                src={credit.posterUrl}
                                alt={credit.title}
                                className="actor-timeline-poster"
                                loading="lazy"
                              />
                            ) : (
                              <div className="actor-timeline-poster-fallback">
                                <Film size={22} />
                              </div>
                            )}
                          </div>

                          <div className="actor-timeline-info">
                            <div className="actor-timeline-top">
                              <span className="actor-timeline-time">
                                {credit.releaseDate
                                  ? formatDateVN(credit.releaseDate)
                                  : 'Đang cập nhật'}
                              </span>
                              <span className="actor-timeline-type">
                                {credit.mediaType === 'tv' ? 'Phim Bộ' : 'Phim Lẻ'}
                              </span>
                              {credit.voteAverage > 0 && (
                                <span className="actor-timeline-rating">
                                  <Star size={11} fill="currentColor" />
                                  <span>{credit.voteAverage}</span>
                                </span>
                              )}
                            </div>

                            <h3 className="actor-timeline-name">{credit.title}</h3>

                            {credit.originalTitle &&
                              credit.originalTitle !== credit.title && (
                                <p className="actor-timeline-origin">
                                  {credit.originalTitle}
                                </p>
                              )}

                            <div className="actor-timeline-meta">
                              {credit.character && (
                                <span className="actor-timeline-role">
                                  Vai: <strong>{credit.character}</strong>
                                </span>
                              )}
                              {credit.episodeCount > 0 &&
                                credit.mediaType === 'tv' && (
                                  <span className="actor-timeline-episodes">
                                    {credit.episodeCount} tập
                                  </span>
                                )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {hasMoreCredits && (
                    <div className="actor-more-wrap">
                      <button
                        type="button"
                        className="actor-btn-more"
                        onClick={() => setVisibleCredits((prev) => prev + CREDITS_BATCH)}
                      >
                        <span>Xem thêm</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
