import { useState, useEffect, useRef } from 'react';
import './css/MascotWidget.css';

const DESKTOP_MEDIA_QUERY = '(min-width: 993px)';

const DIRECTIONS = [
  'up-left',
  'up',
  'up-right',
  'left',
  'center',
  'right',
  'down-left',
  'down',
  'down-right',
];

const REACTIONS = [
  'blink',
  'heart',
  'sparkle',
  'surprised',
  'wink',
  'bashful',
  'sleepy',
  'dizzy',
  'delighted',
];

// Theo chiều kim đồng hồ từ bên phải, khớp với atan2 (trục y hướng xuống)
const CLOCKWISE = [
  'right',
  'down-right',
  'down',
  'down-left',
  'left',
  'up-left',
  'up',
  'up-right',
];
const SECTOR = (Math.PI * 2) / CLOCKWISE.length;
const HYSTERESIS = 0.12;
const DEAD_ZONE = 70;

const REACTION_DURATION_MS = 1100;
const SQUASH_MS = 420;

const SQUASH = [
  { transform: 'scale(1, 1)', easing: 'ease-in' },
  { transform: 'scale(1.10, 0.86)', offset: 0.18, easing: 'ease-out' },
  { transform: 'scale(0.95, 1.08)', offset: 0.45, easing: 'ease-in-out' },
  { transform: 'scale(1.03, 0.97)', offset: 0.72, easing: 'ease-in-out' },
  { transform: 'scale(1, 1)' },
];

function getCellStyle(index) {
  return {
    backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) * 50}%`,
  };
}

function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

const LAYER_STYLE = {
  position: 'absolute',
  inset: 0,
  backgroundSize: '300% 300%',
  backgroundRepeat: 'no-repeat',
};

/**
 * Component hiển thị linh vật Tuấn Kiệt cố định ở góc dưới bên phải (chỉ hiển thị trên màn hình lớn)
 * - Tự động xoay đầu theo con trỏ chuột
 * - Mỗi lần nhấn sẽ hiển thị lần lượt đủ cả 9 biểu cảm khác nhau
 */
export default function MascotWidget({ size = 140 }) {
  const [isLargeScreen, setIsLargeScreen] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(DESKTOP_MEDIA_QUERY).matches : true
  );

  const buttonRef = useRef(null);
  const squashRef = useRef(null);
  const timerRef = useRef(null);
  const nextReactionIndexRef = useRef(0);

  const [direction, setDirection] = useState('center');
  const [activeReactionIndex, setActiveReactionIndex] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);

    const handleChange = (e) => {
      setIsLargeScreen(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Theo dõi con trỏ chuột trên màn hình lớn
  useEffect(() => {
    if (!isLargeScreen || typeof window === 'undefined') return undefined;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return undefined;
    }

    let sector = -1;
    let pointer = null;

    const aim = () => {
      const button = buttonRef.current;
      if (!button || !pointer) return;

      const box = button.getBoundingClientRect();
      const dx = pointer.x - (box.left + box.width / 2);
      const dy = pointer.y - (box.top + box.height / 2);

      if (Math.hypot(dx, dy) < DEAD_ZONE) {
        sector = -1;
        setDirection('center');
        return;
      }

      const angle = Math.atan2(dy, dx);
      if (sector !== -1 && Math.abs(wrapAngle(angle - sector * SECTOR)) < SECTOR / 2 + HYSTERESIS) {
        return;
      }

      sector = (Math.round(angle / SECTOR) + CLOCKWISE.length) % CLOCKWISE.length;
      setDirection(CLOCKWISE[sector]);
    };

    const onPointerMove = (event) => {
      pointer = { x: event.clientX, y: event.clientY };
      aim();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', aim, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', aim);
    };
  }, [isLargeScreen]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!isLargeScreen) return null;

  const handleClick = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const idx = nextReactionIndexRef.current;
    nextReactionIndexRef.current = (idx + 1) % REACTIONS.length;
    setActiveReactionIndex(idx);

    timerRef.current = window.setTimeout(() => {
      setActiveReactionIndex(null);
      timerRef.current = null;
    }, REACTION_DURATION_MS);

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      squashRef.current?.animate(SQUASH, { duration: SQUASH_MS, easing: 'linear' });
    }
  };

  const isReacting = activeReactionIndex !== null;

  return (
    <div className="kfilm-mascot-dock">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleClick}
        aria-label="Linh vật Tuấn Kiệt"
        style={{
          position: 'relative',
          display: 'block',
          flexShrink: 0,
          width: size,
          height: size,
          padding: 0,
          border: 0,
          background: 'transparent',
          appearance: 'none',
          cursor: 'pointer',
          userSelect: 'none',
          outline: 'none',
        }}
      >
        <span
          ref={squashRef}
          style={{
            position: 'relative',
            display: 'block',
            width: '100%',
            height: '100%',
            transformOrigin: '50% 78%',
          }}
        >
          <span
            style={{
              ...LAYER_STYLE,
              backgroundImage: 'url(/mascots/tuankiet/tuankiet-directions.webp?v=2)',
              ...getCellStyle(DIRECTIONS.indexOf(direction)),
              opacity: isReacting ? 0 : 1,
            }}
          />
          <span
            style={{
              ...LAYER_STYLE,
              backgroundImage: 'url(/mascots/tuankiet/tuankiet-reactions.webp?v=2)',
              ...getCellStyle(isReacting ? activeReactionIndex : 0),
              opacity: isReacting ? 1 : 0,
            }}
          />
        </span>
      </button>
    </div>
  );
}
