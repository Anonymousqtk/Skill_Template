package com.example.imagecompress.image.infrastructure;

import com.example.imagecompress.image.domain.CompressedImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ImageRepository extends JpaRepository<CompressedImage, UUID> {
    List<CompressedImage> findByUploadedByOrderByCreatedAtDesc(UUID uploadedBy);
    List<CompressedImage> findAllByOrderByCreatedAtDesc();
    boolean existsByIdAndUploadedBy(UUID id, UUID uploadedBy);
}
