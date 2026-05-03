import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

app = FastAPI(title="Mind Map Editor API")

# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "output")
os.makedirs(DATA_DIR, exist_ok=True)

class FileData(BaseModel):
    filename: str
    content: str

@app.get("/api/files", response_model=List[str])
def list_files():
    try:
        files = [f for f in os.listdir(DATA_DIR) if f.endswith(".opml")]
        return files
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/files/{filename}")
def get_file(filename: str):
    if not filename.endswith(".opml"):
        raise HTTPException(status_code=400, detail="Only OPML files are supported")
    
    filepath = os.path.join(DATA_DIR, filename)
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="File not found")
        
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()
    return {"filename": filename, "content": content}

@app.post("/api/files")
def save_file(data: FileData):
    if not data.filename.endswith(".opml"):
        data.filename += ".opml"
        
    filepath = os.path.join(DATA_DIR, data.filename)
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(data.content)
    return {"message": "File saved successfully", "filename": data.filename}

@app.delete("/api/files/{filename}")
def delete_file(filename: str):
    filepath = os.path.join(DATA_DIR, filename)
    if os.path.exists(filepath):
        os.remove(filepath)
        return {"message": "File deleted"}
    raise HTTPException(status_code=404, detail="File not found")
