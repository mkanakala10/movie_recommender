import React from 'react';

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  overview: string;
}

interface MovieCardProps {
  movie: Movie;
}

const MovieCard: React.FC<MovieCardProps> = ({ movie }) => {
  const imageUrl = movie.poster_path
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : 'https://via.placeholder.com/500x750';

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden m-4">
      <img src={imageUrl} alt={movie.title} className="w-full h-64 object-cover" />
      <div className="p-4">
        <h3 className="font-bold text-lg">{movie.title}</h3>
        <p className="text-gray-600 text-sm mt-2">{movie.overview}</p>
      </div>
    </div>
  );
};

export default MovieCard;
