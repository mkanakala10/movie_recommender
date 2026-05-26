import React from 'react';

interface Movie {
  id: number;
  title: string;
}

interface MovieCardProps {
  movie: Movie;
}

const MovieCard: React.FC<MovieCardProps> = ({ movie }) => {
  return (
    <div className="m-4 rounded-2xl border border-white/10 bg-slate-950/60 p-5 shadow-lg shadow-black/10">
      <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Movie {movie.id}</p>
      <h3 className="mt-3 text-xl font-semibold text-white">{movie.title}</h3>
    </div>
  );
};

export default MovieCard;
