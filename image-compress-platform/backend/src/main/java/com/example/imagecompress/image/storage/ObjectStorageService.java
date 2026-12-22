package com.example.imagecompress.image.storage;

import java.io.InputStream;

public interface ObjectStorageService {
    void ensureBucketExists(String bucket) throws Exception;

    void uploadObject(String bucket, String objectName, InputStream data, long size, String contentType) throws Exception;

    byte[] downloadObject(String bucket, String objectName) throws Exception;

    String generatePresignedGetUrl(String bucket, String objectName, Integer expiresSeconds) throws Exception;

    String generatePresignedPutUrl(String bucket, String objectName, Integer expiresSeconds) throws Exception;

    void deleteObject(String bucket, String objectName) throws Exception;
}
