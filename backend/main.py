from __future__ import annotations

import json
import shutil
import subprocess
import threading
import uuid
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

app = FastAPI(
    title="PanoView AI API",
    description="Video Depth-Aware Panoptic Segmentation",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
ARTIFACT_DIR = BASE_DIR / "artifacts"
UPLOAD_DIR.mkdir(exist_ok=True)
ARTIFACT_DIR.mkdir(exist_ok=True)
app.mount("/api/artifacts", StaticFiles(directory=ARTIFACT_DIR), name="artifacts")

SAMPLE_INTERVAL_SECONDS = 5
MAX_SAMPLED_FRAMES = 120
JOBS: dict[str, dict[str, Any]] = {}
JOBS_LOCK = threading.Lock()


def update_job(video_id: str, **updates: Any) -> None:
    with JOBS_LOCK:
        JOBS[video_id].update(updates)


def analyze_video(video_id: str, video_path: Path) -> None:
    """Probe an uploaded video and extract a bounded set of preview frames."""
    update_job(video_id, status="processing", message="Reading video metadata")
    output_dir = ARTIFACT_DIR / video_id
    output_dir.mkdir(parents=True, exist_ok=True)

    try:
        probe = subprocess.run(
            [
                "ffprobe", "-v", "error", "-select_streams", "v:0",
                "-show_entries", "stream=codec_name,width,height,r_frame_rate,nb_frames,duration:format=duration,format_name",
                "-of", "json", str(video_path),
            ],
            capture_output=True,
            text=True,
            check=True,
            timeout=60,
        )
        probe_data = json.loads(probe.stdout)
        streams = probe_data.get("streams", [])
        if not streams:
            raise ValueError("No video stream was found in this file.")

        stream = streams[0]
        duration = float(stream.get("duration") or probe_data.get("format", {}).get("duration") or 0)
        if duration <= 0:
            raise ValueError("The video has no readable duration.")

        interval = max(SAMPLE_INTERVAL_SECONDS, duration / MAX_SAMPLED_FRAMES)
        update_job(video_id, message="Extracting preview frames")
        subprocess.run(
            [
                "ffmpeg", "-v", "error", "-i", str(video_path), "-vf",
                f"fps=1/{interval:.6f},scale=640:-2", "-frames:v", str(MAX_SAMPLED_FRAMES),
                "-q:v", "3", str(output_dir / "frame-%04d.jpg"),
            ],
            capture_output=True,
            text=True,
            check=True,
            timeout=max(120, min(int(duration * 3), 1800)),
        )

        frame_paths = sorted(output_dir.glob("frame-*.jpg"))
        if not frame_paths:
            raise ValueError("FFmpeg could not extract preview frames from this video.")

        results = {
            "video_id": video_id,
            "metadata": {
                "duration_seconds": round(duration, 3),
                "width": stream.get("width"),
                "height": stream.get("height"),
                "frame_rate": stream.get("r_frame_rate"),
                "codec": stream.get("codec_name"),
                "format": probe_data.get("format", {}).get("format_name"),
            },
            "sampling": {
                "interval_seconds": round(interval, 3),
                "frame_count": len(frame_paths),
            },
            "frames": [
                {
                    "timestamp_seconds": round(index * interval, 3),
                    "url": f"/api/artifacts/{video_id}/{frame_path.name}",
                }
                for index, frame_path in enumerate(frame_paths)
            ],
            "models": {
                "depth_estimation": "not_configured",
                "panoptic_segmentation": "not_configured",
                "temporal_association": "not_configured",
            },
        }
        (output_dir / "results.json").write_text(json.dumps(results, indent=2))
        update_job(video_id, status="completed", message="Video metadata and preview frames are ready")
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired, ValueError, json.JSONDecodeError) as error:
        detail = error.stderr.strip() if isinstance(error, subprocess.CalledProcessError) and error.stderr else str(error)
        update_job(video_id, status="failed", message=f"Video analysis failed: {detail[:500]}")
    except Exception as error:
        update_job(video_id, status="failed", message=f"Unexpected analysis error: {str(error)[:500]}")


@app.get("/")
def home():
    return {"message": "PanoView AI API is running", "status": "online"}


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "pipeline": "ffmpeg_probe_and_frame_sampling",
        "models": {"depth_estimation": "not_configured", "panoptic_segmentation": "not_configured"},
    }


@app.post("/api/upload")
async def upload_video(file: UploadFile = File(...)):
    allowed_extensions = {".mp4", ".avi", ".mov", ".mkv"}
    extension = Path(file.filename or "").suffix.lower()
    if extension not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Unsupported video format")

    video_id = str(uuid.uuid4())
    destination = UPLOAD_DIR / f"{video_id}{extension}"
    try:
        with destination.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    finally:
        await file.close()

    with JOBS_LOCK:
        JOBS[video_id] = {"status": "queued", "message": "Waiting for analysis"}
    threading.Thread(target=analyze_video, args=(video_id, destination), daemon=True).start()
    return {
        "video_id": video_id,
        "filename": file.filename,
        "status": "queued",
        "message": "Video uploaded; analysis started",
    }


@app.get("/api/status/{video_id}")
def processing_status(video_id: str):
    with JOBS_LOCK:
        job = JOBS.get(video_id)
        if not job:
            raise HTTPException(status_code=404, detail="Video analysis job not found")
        return {"video_id": video_id, **job}


@app.get("/api/results/{video_id}")
def analysis_results(video_id: str):
    with JOBS_LOCK:
        job = JOBS.get(video_id)
    if not job:
        raise HTTPException(status_code=404, detail="Video analysis job not found")
    if job["status"] != "completed":
        raise HTTPException(status_code=409, detail="Video analysis is not complete")

    results_path = ARTIFACT_DIR / video_id / "results.json"
    if not results_path.exists():
        raise HTTPException(status_code=404, detail="Analysis results not found")
    return json.loads(results_path.read_text())
