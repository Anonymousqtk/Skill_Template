import { Image } from "./image.model";

export interface JobStatusResponse {
  jobId: string;
  status: string;
  errorMessage: string | null;
  image: Image | null;
}
