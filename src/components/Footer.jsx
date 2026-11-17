import { Link } from 'react-router-dom';
import logoName from '../assets/LogoName.png';

const CURRENT_YEAR = new Date().getFullYear();


function Footer({ customNote }) {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-top">
          <div className="footer-brand">
            <Link to="/" aria-label="KFilm Trang chủ">
              <img src={logoName} alt="KFilm" className="footer-logo" />
            </Link>
            <p className="footer-desc">
              Trang web xem phim trực tuyến miễn phí, cập nhật liên tục các bộ phim mới nhất, phim chiếu rạp, phim bộ, phim lẻ với chất lượng cao.
            </p>
          </div>

          <div className="footer-links">
            <div className="footer-col">
              <h4>Danh Mục</h4>
              <ul>
                <li><Link to="/">Phim Mới Cập Nhật</Link></li>
                <li><Link to="/phim-le">Phim Lẻ</Link></li>
                <li><Link to="/phim-bo">Phim Bộ</Link></li>
                <li><Link to="/the-loai/hoat-hinh">Phim Hoạt Hình</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>
            {customNote || (
              <>
                © {CURRENT_YEAR} KFilm -{' '}
                <a
                  href="https://www.tiktok.com/@dr.gifter306"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-author-link"
                >
                  Dr.Gifter
                </a>
              </>
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
