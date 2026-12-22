package com.example.imagecompress.image.infrastructure;

import com.example.imagecompress.image.domain.ImageJob;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface ImageJobRepository extends JpaRepository<ImageJob, UUID> {
    ImageJob findByIdAndUploadedBy(UUID id, UUID uploadedBy);
}
