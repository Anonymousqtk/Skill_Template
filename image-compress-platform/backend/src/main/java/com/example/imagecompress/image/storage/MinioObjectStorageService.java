package com.example.imagecompress.image.storage;

import io.minio.MinioClient;
import io.minio.GetObjectArgs;
import io.minio.PutObjectArgs;
import io.minio.GetPresignedObjectUrlArgs;
import io.minio.RemoveObjectArgs;
import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;
import java.io.InputStream;
import java.util.concurrent.TimeUnit;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class MinioObjectStorageService implements ObjectStorageService {

    private final MinioClient minioClient;

    @Value("${minio.bucket:imagecompress}")
    private String defaultBucket;

    @Value("${image.storage-type:local}")
    private String storageType;

    @EventListener(ApplicationReadyEvent.class)
    public void init() {
        if (!"minio".equalsIgnoreCase(storageType)) {
            log.info("Storage type is not 'minio', skipping MinIO bucket init");
            return;
        }
        try {
            ensureBucketExists(defaultBucket);
        } catch (Exception e) {
            log.warn("Không thể khởi tạo bucket MinIO: {}", e.getMessage());
        }
    }

    @Override
    public void ensureBucketExists(String bucket) throws Exception {
        boolean found = minioClient.bucketExists(BucketExistsArgs.builder().bucket(bucket).build());
        if (!found) {
            minioClient.makeBucket(MakeBucketArgs.builder().bucket(bucket).build());
            log.info("Tạo bucket MinIO: {}", bucket);
        } else {
            log.info("Bucket đã tồn tại: {}", bucket);
        }
    }

    @Override
    public void uploadObject(String bucket, String objectName, InputStream data, long size, String contentType) throws Exception {
        minioClient.putObject(
            PutObjectArgs.builder()
                .bucket(bucket)
                .object(objectName)
                .stream(data, size, -1)
                .contentType(contentType)
                .build()
        );
        log.info("Upload object MinIO: {}/{}", bucket, objectName);
    }

    @Override
    public byte[] downloadObject(String bucket, String objectName) throws Exception {
        try (InputStream is = minioClient.getObject(
            GetObjectArgs.builder().bucket(bucket).object(objectName).build())) {
            return is.readAllBytes();
        }
    }

    @Override
    public String generatePresignedGetUrl(String bucket, String objectName, Integer expiresSeconds) throws Exception {
        int expiry = expiresSeconds != null ? expiresSeconds : 3600;
        return minioClient.getPresignedObjectUrl(
            GetPresignedObjectUrlArgs.builder()
                .bucket(bucket)
                .object(objectName)
                .expiry(expiry, TimeUnit.SECONDS)
                .build()
        );
    }

    @Override
    public String generatePresignedPutUrl(String bucket, String objectName, Integer expiresSeconds) throws Exception {
        int expiry = expiresSeconds != null ? expiresSeconds : 3600;
        return minioClient.getPresignedObjectUrl(
            GetPresignedObjectUrlArgs.builder()
                .bucket(bucket)
                .object(objectName)
                .expiry(expiry, TimeUnit.SECONDS)
                .build()
        );
    }

    @Override
    public void deleteObject(String bucket, String objectName) throws Exception {
        minioClient.removeObject(
            RemoveObjectArgs.builder().bucket(bucket).object(objectName).build()
        );
    }
}
