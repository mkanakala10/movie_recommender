import uvicorn
import torch
import torch.nn as nn
import torch.optim as optim
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# ==========================================
# 1. THE PYTORCH MODEL
# ==========================================
class MatrixFactorization(nn.Module):
    def __init__(self, num_users, num_movies, embedding_dim):
        super().__init__()
        self.user_embedding = nn.Embedding(num_embeddings=num_users, embedding_dim=embedding_dim)
        self.movie_embedding = nn.Embedding(num_embeddings=num_movies, embedding_dim=embedding_dim)

    def forward(self, user_idx, movie_idx):
        user_vector = self.user_embedding(user_idx)
        movie_vector = self.movie_embedding(movie_idx)
        return (user_vector * movie_vector).sum(dim=1)

# Initialize app and model
app = FastAPI(title="AI Matrix Factorization API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model = MatrixFactorization(num_users=4, num_movies=4, embedding_dim=3)

# ==========================================
# 2. DATASET & TRAINING LOGIC
# ==========================================
movie_catalog = {
    0: "The Matrix",
    1: "Inception",
    2: "Interstellar",
    3: "Toy Story"
}

# [user_id, movie_id, rating]
training_data = [
    [0, 0, 5.0], [0, 1, 4.0], 
    [1, 1, 5.0], [1, 2, 2.0],
    [2, 0, 4.0], [2, 3, 1.0], 
    [3, 2, 5.0], [3, 3, 4.0]
]

# Train the model automatically when the server starts
@app.on_event("startup")
def train_model():
    print("Initializing PyTorch Embeddings and starting training...")
    users = torch.tensor([row[0] for row in training_data], dtype=torch.long)
    movies = torch.tensor([row[1] for row in training_data], dtype=torch.long)
    ratings = torch.tensor([row[2] for row in training_data], dtype=torch.float32)

    loss_fn = nn.MSELoss()
    optimizer = optim.SGD(model.parameters(), lr=0.1)

    for epoch in range(150):
        optimizer.zero_grad()
        predictions = model(users, movies)
        loss = loss_fn(predictions, ratings)
        loss.backward()
        optimizer.step()
        
    print(f"Training complete! Final MSE Loss: {loss.item():.4f}")

# ==========================================
# 3. INFERENCE ENDPOINT
# ==========================================
@app.get("/recommend/{user_id}")
async def get_recommendations(user_id: int):
    results = []
    user_tensor = torch.tensor([user_id])
    
    with torch.no_grad(): # Turn off autograd for fast inference
        for movie_id, title in movie_catalog.items():
            movie_tensor = torch.tensor([movie_id])
            # Predict the rating
            pred_rating = model(user_tensor, movie_tensor).item()
            results.append({
                "movie_id": movie_id, 
                "title": title, 
                "predicted_rating": round(pred_rating, 2)
            })

    # Sort by highest predicted rating
    results.sort(key=lambda x: x["predicted_rating"], reverse=True)
    return {"user_id": user_id, "recommendations": results}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)