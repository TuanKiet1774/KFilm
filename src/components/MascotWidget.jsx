import { Mascot } from 'page-mascot';
import './css/MascotWidget.css';

/**
 * Component hiển thị linh vật Tuấn Kiệt cố định ở góc dưới bên phải màn hình
 */
export default function MascotWidget({ size = 140 }) {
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
