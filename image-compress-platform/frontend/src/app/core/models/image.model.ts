export interface Image {
  id: string;
  url: string;
  originalUrl?: string | null;
  originalName: string;
  originalSize: number;
  compressedSize: number;
  format: string;
  width: number;
  height: number;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
}

export interface PaginatedImages {
  content: Image[];
  totalElements: number;
  totalPages: number;
}

export interface ImageUploadResult {
  id: string;
  url: string;
  originalName: string;
  originalSize: number;
  compressedSize: number;
  format: string;
  width: number;
  height: number;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
}
