import Header from './Header';
import Footer from './Footer';

/**
 * Reusable Layout Component: gói gọn Header + Main Content + Footer
 * @param {Object} props
 * @param {React.ReactNode} props.children - Nội dung chính của trang
 * @param {Object} [props.headerProps] - Các props truyền cho Header
 * @param {Object} [props.footerProps] - Các props truyền cho Footer
 */
function Layout({ children, headerProps = {}, footerProps = {} }) {
  return (
    <div className="app">
      <Header {...headerProps} />
      <main className="main-content">{children}</main>
      <Footer {...footerProps} />
    </div>
  );
}

export default Layout;
