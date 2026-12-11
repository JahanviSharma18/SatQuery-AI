# Satellite Scene Classification — Deployment Package (`final_model`)

Production-ready YOLO11 classification package trained across **105,999 remote sensing images** from 4 major benchmarks:

| Weight File | Benchmark | Images | Classes | Top-1 Accuracy | Best Use Case |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `weights/best_v2.pt` | NWPU-RESISC45 | 31,500 | 45 | **96.80%** | Wide-angle aerial & satellite scenes |
| `weights/best_v4.pt` | PatternNet | 30,400 | 38 | **99.62%** | High-res close-up infrastructure (`solar_panel`, `oil_well`, `airplane`, etc.) |
| `weights/best_v3.pt` | EuroSAT | 27,000 | 10 | **98.78%** | Sentinel-2 land cover (`annualcrop`, `pasture`, `sealake`, etc.) |
| `weights/best_v1.pt` | CLRS + UC Merced | 17,099 | 40 | **92.80%** | General aerial scenes (`bare_land`, `port`, `playground`, etc.) |

---

## 1. Quick Setup

```bash
cd final_model
pip install -r requirements.txt
```

---

## 2. Run as a REST API for Website Integration

Start the FastAPI server:
```bash
uvicorn api:app --host 0.0.0.0 --port 8000
```

Interactive API docs will be live at: `http://localhost:8000/docs`

### Endpoints
* `GET /health` — Check server status & loaded models
* `GET /classes` — List all supported scene classes
* `POST /predict?mode=auto&top_k=5` — Upload an image and get JSON predictions

### Example: JavaScript (`fetch`) for Frontend Website

```javascript
async function classifySatelliteImage(fileInput) {
  const formData = new FormData();
  formData.append("file", fileInput.files[0]);

  const response = await fetch("http://localhost:8000/predict?mode=auto&top_k=5", {
    method: "POST",
    body: formData,
  });

  const data = await response.json();
  console.log("Predicted Scene:", data.label, "Confidence:", data.confidence);
  return data;
}
```

### Example: `curl` Test

```bash
curl -X POST "http://localhost:8000/predict?mode=auto" -F "file=@sample.png"
```

### Sample JSON Response

```json
{
  "filename": "sample.png",
  "label": "airplane",
  "confidence": 0.9814,
  "best_model": "v4",
  "model_name": "PatternNet (YOLO11m-cls)",
  "top_predictions": [
    { "label": "airplane", "confidence": 0.9814 },
    { "label": "ferry_terminal", "confidence": 0.0075 }
  ],
  "all_models": {
    "v2": { "label": "airplane", "confidence": 0.9421 },
    "v4": { "label": "airplane", "confidence": 0.9814 },
    "v3": { "label": "forest", "confidence": 0.8102 }
  }
}
```

---

## 3. Direct Python Usage (Without API)

```python
from classifier import SatelliteSceneClassifier

clf = SatelliteSceneClassifier()
result = clf.predict("path/to/satellite_image.png", mode="auto")
print(result["label"], result["confidence"])
```
