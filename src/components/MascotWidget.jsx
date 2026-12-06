import { useState, useEffect } from 'react';
import { Mascot } from 'page-mascot';
import './css/MascotWidget.css';

const DESKTOP_MEDIA_QUERY = '(min-width: 993px)';

/**
 * Component hiển thị linh vật Tuấn Kiệt cố định ở góc dưới bên phải (chỉ hiển thị trên màn hình lớn)
 */
export default function MascotWidget({ size = 140 }) {
  const [isLargeScreen, setIsLargeScreen] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(DESKTOP_MEDIA_QUERY).matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);

    const handleChange = (e) => {
      setIsLargeScreen(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  if (!isLargeScreen) return null;

  return (
    <div className="kfilm-mascot-dock">
      <Mascot
        directions="/mascots/tuankiet/tuankiet-directions.webp"
        reactions="/mascots/tuankiet/tuankiet-reactions.webp"
        size={size}
        label="Linh vật Tuấn Kiệt"
      />
    </div>
  );
}
