package com.example.imagecompress.image.application;

import com.example.imagecompress.image.api.dto.ImageResponse;
import com.example.imagecompress.image.domain.ImageJob;
import com.example.imagecompress.image.domain.ImageJobStatus;
import com.example.imagecompress.image.infrastructure.ImageJobRepository;
import com.example.imagecompress.image.storage.ObjectStorageService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.UUID;

@Slf4j
@Component
public class ImageCompressJobProcessor {

    private final ImageJobRepository imageJobRepository;
    private final ObjectProvider<ImageService> imageServiceProvider;
    private final ObjectStorageService objectStorageService;
    @Value("${image.bucket:imagecompress}")
    private String imageBucket;

    public ImageCompressJobProcessor(ImageJobRepository imageJobRepository,
                                     ObjectProvider<ImageService> imageServiceProvider,
                                     ObjectStorageService objectStorageService) {
        this.imageJobRepository = imageJobRepository;
        this.imageServiceProvider = imageServiceProvider;
        this.objectStorageService = objectStorageService;
    }

    @Async("image-compress-executor")
    public void processUploadAsync(String jobId, byte[] fileBytes, String originalName, long fileSize,
                                   Double latitude, Double longitude, String watermarkText, UUID uploadedById) {
        ImageJob job = imageJobRepository.findById(UUID.fromString(jobId))
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy job nén: " + jobId));
        job.setStatus(ImageJobStatus.PROCESSING.name());
        imageJobRepository.save(job);

        try {
            ImageResponse res = null;
            try (InputStream is = new ByteArrayInputStream(fileBytes)) {
                res = imageServiceProvider.getObject().doCompress(is, originalName, fileSize, latitude, longitude, watermarkText, uploadedById);
            }
            job.setStatus(ImageJobStatus.DONE.name());
            job.setImageId(res != null ? res.getId() : null);
            imageJobRepository.save(job);
            log.info("Job {} completed: imageId={}", jobId, job.getImageId());
        } catch (Exception e) {
            log.error("Job {} failed: {}", jobId, e.getMessage(), e);
            job.setStatus(ImageJobStatus.FAILED.name());
            job.setErrorMessage(e.getMessage());
            imageJobRepository.save(job);
        }
    }

    @Async("image-compress-executor")
    public void processObjectAsync(String jobId, String objectName, Double latitude,
                                   Double longitude, String watermarkText, UUID uploadedById) {
        ImageJob job = imageJobRepository.findById(UUID.fromString(jobId))
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy job nén: " + jobId));
        job.setStatus(ImageJobStatus.PROCESSING.name());
        imageJobRepository.save(job);

        try {
            byte[] data = objectStorageService.downloadObject(imageBucket, objectName);
            try (InputStream is = new ByteArrayInputStream(data)) {
                ImageResponse res = imageServiceProvider.getObject().doCompress(is, objectName, data.length, latitude, longitude, watermarkText, uploadedById);
                job.setStatus(ImageJobStatus.DONE.name());
                job.setImageId(res.getId());
                job.setImageUrl(res.getUrl());
            }
            imageJobRepository.save(job);
            log.info("Job {} (from object {}) completed: imageId={}", jobId, objectName, job.getImageId());
        } catch (Exception e) {
            log.error("Job {} (from object {}) failed: {}", jobId, objectName, e.getMessage(), e);
            job.setStatus(ImageJobStatus.FAILED.name());
            job.setErrorMessage(e.getMessage());
            imageJobRepository.save(job);
        }
    }
}
