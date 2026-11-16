import logoName from '../assets/LogoName.png';
import { API_BASE_URL } from '../utils/constants';

const CURRENT_YEAR = new Date().getFullYear();

/**
 * Reusable Footer Component
 * @param {Object} props
 * @param {React.ReactNode} [props.customNote] - Ghi chú tùy chỉnh ở chân trang
 */
function Footer({ customNote }) {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-top">
          <div className="footer-brand">
            <img src={logoName} alt="KFilm" className="footer-logo" />
            <p className="footer-desc">
              Trang web xem phim trực tuyến miễn phí, cập nhật liên tục các bộ phim mới nhất, phim chiếu rạp, phim bộ, phim lẻ với chất lượng cao.
            </p>
          </div>

          <div className="footer-links">
            <div className="footer-col">
              <h4>Danh Mục</h4>
              <ul>
                <li><a href="#phim-moi">Phim Mới Cập Nhật</a></li>
                <li><a href="#phim-le">Phim Lẻ</a></li>
                <li><a href="#phim-bo">Phim Bộ</a></li>
                <li><a href="#hoat-hinh">Phim Hoạt Hình</a></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Thông Tin</h4>
              <ul>
                <li><a href="#about">Về KFilm</a></li>
                <li><a href="#dmca">Chính Sách DMCA</a></li>
                <li><a href="#contact">Liên Hệ</a></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            {customNote || (
              <>
                © {CURRENT_YEAR} KFilm. Toàn bộ nội dung và dữ liệu được cung cấp bởi{' '}
                <a href={API_BASE_URL} target="_blank" rel="noreferrer">
                  phimapi.com
                </a>
                .
              </>
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
