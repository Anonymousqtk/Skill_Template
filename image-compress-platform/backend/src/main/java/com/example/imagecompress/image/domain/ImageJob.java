package com.example.imagecompress.image.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "image_jobs")
@Getter
@Setter
public class ImageJob {
    @Id
    private UUID id;

    @Column(nullable = false, length = 20)
    private String status = "PENDING";

    @Column(name = "original_name", length = 255)
    private String originalName;

    @Column(name = "original_size")
    private long originalSize;

    @Column(name = "image_id")
    private UUID imageId;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "error_message", length = 1000)
    private String errorMessage;

    @Column(name = "uploaded_by", nullable = false)
    private UUID uploadedBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}
