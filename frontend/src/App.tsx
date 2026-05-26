import React, { useState } from 'react';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import MovieList from './components/MovieList';
import RecommendationList from './components/RecommendationList';

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  overview: string;
}

const App: React.FC = () => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [recommendations, setRecommendations] = useState<Movie[]>([]);

  const handleSearch = async (_query: string) => {
    // Mock search results
    const mockMovies: Movie[] = [
      { id: 1, title: 'Movie 1', poster_path: '', overview: 'Overview 1' },
      { id: 2, title: 'Movie 2', poster_path: '', overview: 'Overview 2' },
      { id: 3, title: 'Movie 3', poster_path: '', overview: 'Overview 3' },
    ];
    setMovies(mockMovies);

    // Mock recommendations
    const mockRecommendations: Movie[] = [
      { id: 4, title: 'Recommended 1', poster_path: '', overview: 'Overview 4' },
      { id: 5, title: 'Recommended 2', poster_path: '', overview: 'Overview 5' },
    ];
    setRecommendations(mockRecommendations);
  };

  return (
    <div className="bg-gray-100 min-h-screen">
      <Header />
      <main className="container mx-auto">
        <SearchBar onSearch={handleSearch} />
        {movies.length > 0 && <MovieList movies={movies} />}
        {recommendations.length > 0 && <RecommendationList movies={recommendations} />}
      </main>
    </div>
  );
};

export default App;
