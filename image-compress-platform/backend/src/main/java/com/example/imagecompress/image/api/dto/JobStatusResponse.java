package com.example.imagecompress.image.api.dto;

import com.example.imagecompress.image.domain.ImageJobStatus;
import java.time.Instant;
import java.util.UUID;

public class JobStatusResponse {
    private UUID jobId;
    private String status;
    private String errorMessage;
    private ImageResponse image;

    public JobStatusResponse() {}

    public JobStatusResponse(UUID jobId, String status, String errorMessage, ImageResponse image) {
        this.jobId = jobId;
        this.status = status;
        this.errorMessage = errorMessage;
        this.image = image;
    }

    public UUID getJobId() { return jobId; }
    public void setJobId(UUID jobId) { this.jobId = jobId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
    public ImageResponse getImage() { return image; }
    public void setImage(ImageResponse image) { this.image = image; }
}
