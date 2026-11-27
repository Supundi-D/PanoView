
import type { VideoUploadResponse } from "../types/video";

const API_BASE_URL = "http://localhost:8000";

export const uploadVideo = (
  file: File,
  onProgress: (progress: number) => void
): Promise<VideoUploadResponse> => {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();

    xhr.open("POST", `${API_BASE_URL}/api/upload`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(
          Math.round((event.loaded / event.total) * 100)
        );
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText));
      } else {
        let message = "Video upload failed.";
        try {
          const response = JSON.parse(xhr.responseText);
          message = response.detail || message;
        } catch {
          // Keep the generic message if the server did not return JSON.
        }
        reject(new Error(message));
      }
    };

    xhr.onerror = () => reject(new Error("Network error."));
    xhr.send(formData);
  });
};

export interface AnalysisStatus {
  video_id: string;
  status: "queued" | "processing" | "completed" | "failed";
  message: string;
}

export interface AnalysisResults {
  video_id: string;
  metadata: {
    duration_seconds: number;
    width: number;
    height: number;
    frame_rate: string;
    codec: string;
    format: string;
  };
  sampling: { interval_seconds: number; frame_count: number };
  frames: { timestamp_seconds: number; url: string }[];
  models: Record<string, string>;
}

export const getAnalysisStatus = async (videoId: string): Promise<AnalysisStatus> => {
  const response = await fetch(`${API_BASE_URL}/api/status/${videoId}`);
  if (!response.ok) throw new Error("Could not get analysis status.");
  return response.json();
};

export const getAnalysisResults = async (videoId: string): Promise<AnalysisResults> => {
  const response = await fetch(`${API_BASE_URL}/api/results/${videoId}`);
  if (!response.ok) throw new Error("Could not get analysis results.");
  return response.json();
};
