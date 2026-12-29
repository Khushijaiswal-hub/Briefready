from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="BriefReady API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class AnalyzeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)

SAMPLE_TEXT = ("I need a modern website for my bakery with a menu page "
               "and a contact form. I'll send the photos. Need it ASAP.")

@app.get("/")
def home():
    return {"message": "BriefReady backend is running"}

@app.post("/analyze")
def analyze(request: AnalyzeRequest):
    # Temporary: returns the same sample whatever you send
    return {
        "is_sample": True,
        "original": SAMPLE_TEXT,
        "points": [
            {"title": "Menu page", "label": "confirmed", "quote": "a menu page"},
            {"title": "Contact form", "label": "confirmed", "quote": "a contact form"},
            {"title": "Photos from client", "label": "confirmed", "quote": "I'll send the photos"},
            {"title": "Design style", "label": "unclear", "quote": "modern"},
            {"title": "Deadline", "label": "unclear", "quote": "ASAP"},
            {"title": "Budget", "label": "missing", "quote": None},
            {"title": "Text content", "label": "missing", "quote": None},
        ],
        "questions": [
            "What date do you need the website by?",
            "What is your budget?",
            "Who will write the text?",
            "What does 'modern' mean to you? Can you share an example site?",
        ],
    }