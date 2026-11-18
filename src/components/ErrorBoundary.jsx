import { Component } from 'react';
import ErrorPage from '../pages/ErrorPage';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || '',
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary]:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <ErrorPage
          type="500"
          title="Hệ thống gặp sự cố không mong muốn"
          description="Đã xảy ra lỗi trong quá trình hiển thị trang. Vui lòng thử tải lại trang hoặc quay về trang chủ."
          hint={this.state.errorMessage || undefined}
          onRetry={this.handleReset}
          showBackButton={true}
        />
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
