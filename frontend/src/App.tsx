import React, { useEffect, useState } from 'react';
import Header from './components/Header';
import RecommendationList from './components/RecommendationList';

interface Movie {
  id: number;
  title: string;
}

interface Recommendation {
  id: number;
  title: string;
}

const fallbackSurveyMovies: Movie[] = [
  { id: 603, title: 'The Matrix' },
  { id: 862, title: 'Toy Story' },
  { id: 680, title: 'Pulp Fiction' },
  { id: 8844, title: 'Jumanji' },
  { id: 11036, title: 'The Notebook' },
];

const App: React.FC = () => {
  const [surveyMovies, setSurveyMovies] = useState<Movie[]>(fallbackSurveyMovies);
  const [ratings, setRatings] = useState<Record<number, number>>(
    Object.fromEntries(fallbackSurveyMovies.map((movie) => [movie.id, 3])),
  );
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadSurveyCatalog = async () => {
      try {
        const response = await fetch('http://localhost:8000/survey-catalog');

        if (!response.ok) {
          return;
        }

        const data = (await response.json()) as { movies?: Movie[] };
        if (!data.movies?.length) {
          return;
        }

        setSurveyMovies(data.movies);
        setRatings(
          Object.fromEntries(data.movies.map((movie) => [movie.id, 3])),
        );
      } catch {
        setSurveyMovies(fallbackSurveyMovies);
        setRatings(
          Object.fromEntries(fallbackSurveyMovies.map((movie) => [movie.id, 3])),
        );
      }
    };

    void loadSurveyCatalog();
  }, []);

  const handleRatingChange = (movieId: number, value: number) => {
    setRatings((currentRatings) => ({
      ...currentRatings,
      [movieId]: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('http://localhost:8000/onboard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ratings: Object.fromEntries(
            surveyMovies.map((movie) => [movie.id, ratings[movie.id] ?? 3]),
          ),
        }),
      });

      if (!response.ok) {
        throw new Error('Unable to fetch recommendations');
      }

      const data = (await response.json()) as {
        recommendations?: Recommendation[];
      };

      setRecommendations(data.recommendations ?? []);
    } catch {
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#1d2340_0%,_#0b1020_38%,_#050816_100%)] text-white">
      <Header />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
        <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-2xl shadow-black/20 backdrop-blur">
          <div className="space-y-4">
            <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">Cold start onboarding</p>
            <h2 className="max-w-2xl text-4xl font-semibold leading-tight sm:text-5xl">
              Rate a handful of films and let the model map your taste profile.
            </h2>
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-xl shadow-black/20 backdrop-blur">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-300/80">Survey</p>
              <h3 className="mt-1 text-2xl font-semibold">Rate each seed movie</h3>
            </div>
            <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300">
              Scale: 1 to 5 stars
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {surveyMovies.map((movie) => (
              <div key={movie.id} className="rounded-[1.5rem] border border-white/10 bg-slate-950/60 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Movie {movie.id}</p>
                    <h4 className="mt-2 text-xl font-semibold text-white">{movie.title}</h4>
                  </div>
                  <div className="rounded-2xl bg-cyan-400/10 px-3 py-2 text-sm font-semibold text-cyan-200">
                    {ratings[movie.id] ?? 3}.0
                  </div>
                </div>

                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={ratings[movie.id] ?? 3}
                  onChange={(event) => handleRatingChange(movie.id, Number(event.target.value))}
                  className="mt-5 w-full accent-cyan-400"
                />

                <div className="mt-3 flex justify-between text-xs text-slate-400">
                  <span>Dislike</span>
                  <span>Neutral</span>
                  <span>Love it</span>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center rounded-2xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? 'Generating recommendations...' : 'Submit ratings'}
            </button>
          </form>
        </section>

        {recommendations.length > 0 && (
          <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-xl shadow-black/20 backdrop-blur">
            <RecommendationList movies={recommendations} />
          </section>
        )}
      </main>
    </div>
  );
};

export default App;
