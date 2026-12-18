/** Shared types between the API and the web app. */

export interface Apod {
  date: string;
  title: string;
  explanation: string;
  mediaType: "image" | "video" | "other";
  url: string;
  hdUrl?: string;
  thumbnailUrl?: string;
  copyright?: string;
}

export interface ApiError {
  status: "error";
  message: string;
}
