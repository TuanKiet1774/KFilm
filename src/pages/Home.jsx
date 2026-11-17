import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { filmService } from '../services';
import { DEFAULT_CDN_IMAGE } from '../utils/constants';
import { HeroSlider, RankingRow, MovieRow } from '../components';
import { RefreshCw } from 'lucide-react';
import './Home.css';

/**
 * Trang Home:
 * 1. Slide ảnh chạy các thumb của phim mới nhất (Khoảng 10 thumb)
 * 2. Bảng xếp hạng phim (Top 10 với số thứ tự to theo mẫu ảnh)
 * 3. Các dãy phim (Phim mới, Phim lẻ, Phim bộ, Phim ngắn) ~10 phim mỗi dãy, cuộn/kéo chuột, nút Xem thêm
 */
function Home({ onNavigateTab, onSelectFilm }) {
  const navigate = useNavigate();
  const [sliderFilms, setSliderFilms] = useState([]);
  const [rankingFilms, setRankingFilms] = useState([]);
  const [newFilms, setNewFilms] = useState([]);
  const [singleFilms, setSingleFilms] = useState([]);
  const [seriesFilms, setSeriesFilms] = useState([]);
  const [shortFilms, setShortFilms] = useState([]);
  const [cartoonFilms, setCartoonFilms] = useState([]);

  const [singleCdn, setSingleCdn] = useState(DEFAULT_CDN_IMAGE);
  const [seriesCdn, setSeriesCdn] = useState(DEFAULT_CDN_IMAGE);
  const [shortCdn, setShortCdn] = useState(DEFAULT_CDN_IMAGE);
  const [cartoonCdn, setCartoonCdn] = useState(DEFAULT_CDN_IMAGE);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCancelled = false;

    const fetchHomeData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Gọi đồng thời 5 API: Phim mới cập nhật, Phim lẻ, Phim bộ, Phim ngắn, Phim hoạt hình
        const [newRes, singleRes, seriesRes, shortRes, cartoonRes] = await Promise.all([
          filmService.getNewUpdatedFilms(1),
          filmService.getSingleFilms(1, 10),
          filmService.getSeriesFilms(1, 10),
          filmService.getShortFilms(1, 10),
          filmService.getCartoons(1, 10),
        ]);

        if (isCancelled) return;

        // 1. Phim mới cập nhật: 10 phim đầu cho Hero Slider, 10 phim tiếp theo cho Bảng xếp hạng và Dãy phim
        if (newRes?.items) {
          const allNew = newRes.items;
          setSliderFilms(allNew.slice(0, 10));
          setRankingFilms(allNew.slice(0, 10));
          setNewFilms(allNew.slice(0, 10));
        }

        // 2. Phim lẻ
        if (singleRes?.data) {
          setSingleFilms((singleRes.data.items || []).slice(0, 10));
          if (singleRes.data.APP_DOMAIN_CDN_IMAGE) {
            setSingleCdn(singleRes.data.APP_DOMAIN_CDN_IMAGE);
          }
        }

        // 3. Phim bộ
        if (seriesRes?.data) {
          setSeriesFilms((seriesRes.data.items || []).slice(0, 10));
          if (seriesRes.data.APP_DOMAIN_CDN_IMAGE) {
            setSeriesCdn(seriesRes.data.APP_DOMAIN_CDN_IMAGE);
          }
        }

        // 4. Phim ngắn
        if (shortRes?.data) {
          setShortFilms((shortRes.data.items || []).slice(0, 10));
          if (shortRes.data.APP_DOMAIN_CDN_IMAGE) {
            setShortCdn(shortRes.data.APP_DOMAIN_CDN_IMAGE);
          }
        }

        // 5. Phim hoạt hình
        if (cartoonRes?.data) {
          setCartoonFilms((cartoonRes.data.items || []).slice(0, 10));
          if (cartoonRes.data.APP_DOMAIN_CDN_IMAGE) {
            setCartoonCdn(cartoonRes.data.APP_DOMAIN_CDN_IMAGE);
          }
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Lỗi khi tải dữ liệu trang chủ:', err);
          setError(err.message || 'Không thể tải dữ liệu trang chủ. Vui lòng thử lại!');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchHomeData();

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleRetry = () => {
    window.location.reload();
  };

  if (error) {
    return (
      <div className="home-error-container">
        <p className="home-error-text">{error}</p>
        <button type="button" className="btn-retry" onClick={handleRetry}>
          <RefreshCw size={15} style={{ marginRight: 6, display: 'inline' }} />
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <div className="home-page">
      {/* 1. Slide ảnh chạy các thumb của phim mới nhất */}
      <HeroSlider
        films={sliderFilms}
        cdnDomain={DEFAULT_CDN_IMAGE}
        onSelectFilm={onSelectFilm}
        loading={loading}
      />

      {/* 2. Component Bảng Xếp Hạng */}
      <RankingRow
        title="Bảng Xếp Hạng"
        films={rankingFilms}
        cdnDomain={DEFAULT_CDN_IMAGE}
        onSelectFilm={onSelectFilm}
        loading={loading}
      />

      {/* 3. Dãy phim: Phim mới cập nhật */}
      <MovieRow
        title="Phim Mới Cập Nhật"
        icon={<i className="fa-solid fa-fire"></i>}
        films={newFilms}
        cdnDomain={DEFAULT_CDN_IMAGE}
        onSeeMore={() => {
          if (onNavigateTab) onNavigateTab('phim-moi');
          else navigate('/phim-moi');
        }}
        onSelectFilm={onSelectFilm}
        loading={loading}
      />

      {/* 4. Dãy phim: Phim Lẻ Đặc Sắc */}
      <MovieRow
        title="Phim Lẻ"
        icon={<i className="fa-solid fa-film"></i>}
        films={singleFilms}
        cdnDomain={singleCdn}
        onSeeMore={() => {
          if (onNavigateTab) onNavigateTab('phim-le');
          else navigate('/phim-le');
        }}
        onSelectFilm={onSelectFilm}
        loading={loading}
      />

      {/* 5. Dãy phim: Phim Bộ Tuyển Chọn */}
      <MovieRow
        title="Phim Bộ"
        icon={<i className="fa-solid fa-tv"></i>}
        films={seriesFilms}
        cdnDomain={seriesCdn}
        onSeeMore={() => {
          if (onNavigateTab) onNavigateTab('phim-bo');
          else navigate('/phim-bo');
        }}
        onSelectFilm={onSelectFilm}
        loading={loading}
      />

      {/* 6. Dãy phim: Phim Ngắn Đặc Sắc */}
      <MovieRow
        title="Phim Ngắn"
        icon={<i className="fa-solid fa-clapperboard"></i>}
        films={shortFilms}
        cdnDomain={shortCdn}
        onSeeMore={() => {
          if (onNavigateTab) onNavigateTab('phim-ngan');
          else navigate('/phim-ngan');
        }}
        onSelectFilm={onSelectFilm}
        loading={loading}
      />

      {/* 7. Dãy phim: Phim Hoạt Hình Đặc Sắc */}
      <MovieRow
        title="Phim Hoạt Hình"
        icon={<i className="fa-solid fa-wand-magic-sparkles"></i>}
        films={cartoonFilms}
        cdnDomain={cartoonCdn}
        onSeeMore={() => {
          if (onNavigateTab) onNavigateTab('hoat-hinh');
          else navigate('/hoat-hinh');
        }}
        onSelectFilm={onSelectFilm}
        loading={loading}
      />
    </div>
  );
}

export default Home;
