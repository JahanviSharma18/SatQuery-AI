from fastapi import FastAPI, File, Query, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from classifier import MODEL_SPECS, SatelliteSceneClassifier

app = FastAPI(
    title="Satellite Scene Classification API",
    description="YOLO11 ensemble trained on 106,000+ remote sensing images (CLRS, UC Merced, NWPU-RESISC45, EuroSAT, PatternNet).",
    version="1.0.0",
)

# Allow frontend websites (React, Next.js, Vue, plain HTML) to call this API directly
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

classifier = SatelliteSceneClassifier()


@app.get("/health")
def health():
    return {
        "status": "ok",
        "loaded_models": list(classifier.models.keys()),
        "specs": {k: MODEL_SPECS[k] for k in classifier.models},
    }


@app.get("/classes")
def classes():
    all_classes = classifier.get_all_classes()
    unique_classes = sorted({c for cls_list in all_classes.values() for c in cls_list})
    return {
        "total_unique_classes": len(unique_classes),
        "unique_classes": unique_classes,
        "by_model": all_classes,
    }


@app.post("/predict")
async def predict(
    file: UploadFile = File(...),
    mode: str = Query("auto", description="Model mode: 'auto', 'v1', 'v2', 'v3', or 'v4'"),
    top_k: int = Query(5, ge=1, le=10, description="Number of top predictions to return"),
):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be an image.")

    image_bytes = await file.read()
    try:
        result = classifier.predict(image_bytes, mode=mode, top_k=top_k)
        return {"filename": file.filename, **result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference failed: {e}")
