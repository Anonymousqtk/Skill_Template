package com.example.imagecompress.image.api.dto;

import java.time.Instant;
import java.util.UUID;

public class ImageResponse {
    private UUID id;
    private String url;
    private String originalUrl;
    private String originalName;
    private long originalSize;
    private long compressedSize;
    private String format;
    private Integer width;
    private Integer height;
    private Double latitude;
    private Double longitude;
    private Instant createdAt;

    public ImageResponse() {}

    public ImageResponse(UUID id, String url, String originalUrl, String originalName, long originalSize,
                         long compressedSize, String format, Integer width, Integer height,
                         Double latitude, Double longitude, Instant createdAt) {
        this.id = id;
        this.url = url;
        this.originalUrl = originalUrl;
        this.originalName = originalName;
        this.originalSize = originalSize;
        this.compressedSize = compressedSize;
        this.format = format;
        this.width = width;
        this.height = height;
        this.latitude = latitude;
        this.longitude = longitude;
        this.createdAt = createdAt;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }
    public String getOriginalUrl() { return originalUrl; }
    public void setOriginalUrl(String originalUrl) { this.originalUrl = originalUrl; }
    public String getOriginalName() { return originalName; }
    public void setOriginalName(String originalName) { this.originalName = originalName; }
    public long getOriginalSize() { return originalSize; }
    public void setOriginalSize(long originalSize) { this.originalSize = originalSize; }
    public long getCompressedSize() { return compressedSize; }
    public void setCompressedSize(long compressedSize) { this.compressedSize = compressedSize; }
    public String getFormat() { return format; }
    public void setFormat(String format) { this.format = format; }
    public Integer getWidth() { return width; }
    public void setWidth(Integer width) { this.width = width; }
    public Integer getHeight() { return height; }
    public void setHeight(Integer height) { this.height = height; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
