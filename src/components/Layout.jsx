import Header from './Header';
import Footer from './Footer';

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
