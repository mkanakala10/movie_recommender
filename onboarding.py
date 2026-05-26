import uvicorn
import torch
import torch.nn as nn
import torch.optim as optim
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict

app = FastAPI(title="Cold Start Onboarding API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==========================================
# 1. THE PRE-TRAINED ENVIRONMENT
# ==========================================
# Imagine this was loaded from your overnight training script
EMBEDDING_DIM = 50
import pandas as pd

# Load just the ID and Title columns, drop the rest
meta_df = pd.read_csv("movies_metadata.csv", usecols=['id', 'title'], low_memory=False)

# Convert it into a fast Python dictionary: { movie_id: "Movie Title" }
# We force errors='coerce' to skip the broken rows we found earlier
meta_df['id'] = pd.to_numeric(meta_df['id'], errors='coerce')
meta_df = meta_df.dropna(subset=['id', 'title'])

movie_dictionary = pd.Series(meta_df.title.values, index=meta_df.id.astype(int)).to_dict()
movie_ids = meta_df.id.astype(int).tolist()
movie_id_to_embedding_index = {movie_id: index for index, movie_id in enumerate(movie_ids)}
embedding_index_to_movie_id = {index: movie_id for movie_id, index in movie_id_to_embedding_index.items()}
print("Loading pre-trained global movie embeddings...")
global_movie_embeddings = nn.Embedding(num_embeddings=len(movie_ids), embedding_dim=EMBEDDING_DIM)

# CRITICAL MLOPS STEP: Freeze the global movie weights!
# We do not want one new user's weird tastes to ruin the math for everyone else.
global_movie_embeddings.weight.requires_grad = False

# The 5 "Representative" Movies we show on the signup screen
survey_catalog = {
    603: "The Matrix",
    862: "Toy Story",
    680: "Pulp Fiction",
    8844: "Jumanji",
    11036: "The Notebook"
}

# ==========================================
# 2. THE API SCHEMAS
# ==========================================
class SurveyResponse(BaseModel):
    # A dictionary of movie_id: star_rating (e.g., {603: 5.0, 862: 1.0})
    ratings: Dict[int, float] 

# ==========================================
# 3. THE CATALOG ENDPOINT
# ==========================================
@app.get("/survey-catalog")
async def get_survey_catalog():
    return {
        "movies": [
            {"id": movie_id, "title": title}
            for movie_id, title in survey_catalog.items()
        ]
    }

# ==========================================
# 4. THE MICRO-TUNING ENDPOINT
# ==========================================
@app.post("/onboard")
async def onboard_new_user(survey: SurveyResponse):
    
    # 1. Parse the user's survey responses
    rated_movie_ids = [movie_id for movie_id in survey.ratings.keys() if movie_id in movie_id_to_embedding_index]
    if not rated_movie_ids:
        return {"message": "No rated movies matched the catalog.", "recommendations": []}

    movie_indices = torch.tensor(
        [movie_id_to_embedding_index[movie_id] for movie_id in rated_movie_ids],
        dtype=torch.long,
    )
    actual_ratings = torch.tensor(list(survey.ratings.values()), dtype=torch.float32)
    actual_ratings = torch.tensor([survey.ratings[movie_id] for movie_id in rated_movie_ids], dtype=torch.float32)

    # 2. Initialize a brand new vector JUST for this user
    # It starts as random noise
    new_user_vector = nn.Embedding(num_embeddings=1, embedding_dim=EMBEDDING_DIM)
    
    # 3. Setup the Micro-Training Loop
    loss_fn = nn.MSELoss()
    # High learning rate because we want it to converge instantly
    optimizer = optim.Adam(new_user_vector.parameters(), lr=0.1) 

    # 4. Train ONLY the new user's vector against the frozen movie vectors
    print("Micro-tuning vector for incoming survey...")
    for epoch in range(100):
        optimizer.zero_grad()
        
        # Look up the frozen vectors for the movies they rated
        frozen_movies = global_movie_embeddings(movie_indices)
        # Look up their current (training) vector
        user_state = new_user_vector(torch.tensor([0])) 
        
        # Calculate dot product
        predictions = (user_state * frozen_movies).sum(dim=1)
        
        # Optimize
        loss = loss_fn(predictions, actual_ratings)
        loss.backward()
        optimizer.step()

    print(f"Micro-tuning complete. Final error: {loss.item():.4f}")

    # Now that we know their mathematical tastes, multiply their vector by ALL 1000 movies
    with torch.no_grad():
        final_user_state = new_user_vector(torch.tensor([0]))
        all_movies = global_movie_embeddings.weight
        
        # Matrix multiplication to get scores for every movie at once
        all_predictions = torch.matmul(all_movies, final_user_state.T).squeeze()
        
        # Get the indices of the top 5 highest scores
        top_5_indices = torch.topk(all_predictions, 5).indices.tolist()

    recommended_movies = [
        {
            "id": embedding_index_to_movie_id.get(idx, idx), 
            "title": movie_dictionary.get(embedding_index_to_movie_id.get(idx, idx), f"Unknown Movie (ID: {idx})")
        } 
        for idx in top_5_indices
    ]

    return {
        "message": "Successfully mapped the survey into the latent space.",
        "recommendations": recommended_movies
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)