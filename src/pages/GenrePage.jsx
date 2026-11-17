import { useParams } from 'react-router-dom';
import FilmCategoryPage from './FilmCategoryPage';

function GenrePage({ onSelectFilm }) {
  const { slug } = useParams();

  return (
    <FilmCategoryPage
      key={slug}
      categoryType="the-loai"
      categorySlug={slug}
      onSelectFilm={onSelectFilm}
    />
  );
}

export default GenrePage;
