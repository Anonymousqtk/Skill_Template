package com.example.imagecompress.image.application;

import com.drew.imaging.ImageMetadataReader;
import com.drew.metadata.Metadata;
import com.drew.metadata.exif.ExifDirectoryBase;
import com.drew.metadata.exif.GpsDirectory;
import com.example.imagecompress.image.domain.CompressedImage;
import com.example.imagecompress.image.domain.ImageJob;
import com.example.imagecompress.image.domain.ImageJobStatus;
import com.example.imagecompress.image.api.dto.ImageResponse;
import com.example.imagecompress.image.api.dto.JobStatusResponse;
import com.example.imagecompress.image.infrastructure.ImageJobRepository;
import com.example.imagecompress.image.infrastructure.ImageRepository;
import com.example.imagecompress.image.storage.ObjectStorageService;
import com.example.imagecompress.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.imgscalr.Scalr;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class ImageService {

    private static final Logger log = LoggerFactory.getLogger(ImageService.class);

    private final ImageRepository imageRepository;
    private final ImageJobRepository imageJobRepository;
    private final ObjectStorageService objectStorageService;
    private final VipsImageCompressor vipsImageCompressor;
    private final OxipngCompressor oxipngCompressor;
    private final JpegxlCompressor jpegxlCompressor;
    private final JpegtranCompressor jpegtranCompressor;
    private final ImageCompressJobProcessor jobProcessor;
    @Value("${image.storage-path:./uploads}")
    private String storagePath;
    @Value("${image.storage-type:local}")
    private String storageType;
    @Value("${image.bucket:imagecompress}")
    private String imageBucket;
    @Value("${image.max-width:1920}")
    private int maxWidth;
    @Value("${image.max-height:1920}")
    private int maxHeight;
    @Value("${image.jpeg-quality:0.95f}")
    private float jpegQuality;
    @Value("${image.webp-quality:0.90f}")
    private float webpQuality;
    @Value("${image.avif-quality:0.90f}")
    private float avifQuality;
    @Value("${image.min-ssim:0.97}")
    private double minSsim;
    @Value("${image.format:WEBP}")
    private String preferredFormat;
    @Value("${image.resize-method:QUALITY}")
    private String resizeMethod;
    @Value("${image.progressive-jpeg:true}")
    private boolean progressiveJpeg;
    @Value("${image.lossless-webp:false}")
    private boolean losslessWebp;
    @Value("${image.lossless-avif:false}")
    private boolean losslessAvif;
    @Value("${image.lossless-png:false}")
    private boolean losslessPng;
    @Value("${image.jpegxl-enabled:false}")
    private boolean jpegxlEnabled;
    @Value("${image.jpegxl-command:cjxl}")
    private String jpegxlCommand;
    @Value("${image.oxipng-enabled:false}")
    private boolean oxipngEnabled;
    @Value("${image.oxipng-command:oxipng}")
    private String oxipngCommand;
    @Value("${image.jpegtran-enabled:false}")
    private boolean jpegtranEnabled;
    @Value("${image.jpegtran-command:jpegtran}")
    private String jpegtranCommand;
    @Value("${image.preserve-original:true}")
    private boolean preserveOriginal;

    public ImageResponse compressAndStore(MultipartFile file, Double latitude, Double longitude,
                                          String watermarkText, UUID uploadedById) {
        try {
            return doCompress(file.getInputStream(), file.getOriginalFilename(), file.getSize(),
                latitude, longitude, watermarkText, uploadedById);
        } catch (IOException e) {
            throw new RuntimeException("Không đọc được file upload: " + e.getMessage(), e);
        }
    }

    public void createJobAndCompressAsync(String jobId, MultipartFile file, Double latitude,
                                          Double longitude, String watermarkText, UUID uploadedById) {
        ImageJob job = new ImageJob();
        job.setId(UUID.fromString(jobId));
        job.setStatus(ImageJobStatus.PENDING.name());
        job.setOriginalName(file.getOriginalFilename());
        job.setOriginalSize(file.getSize());
        job.setUploadedBy(uploadedById);
        imageJobRepository.save(job);

        byte[] fileBytes;
        try {
            fileBytes = file.getBytes();
        } catch (IOException e) {
            job.setStatus(ImageJobStatus.FAILED.name());
            job.setErrorMessage("Không đọc được file upload: " + e.getMessage());
            imageJobRepository.save(job);
            return;
        }

        submitAsyncAfterCommit(() -> jobProcessor.processUploadAsync(jobId, fileBytes, file.getOriginalFilename(), file.getSize(),
            latitude, longitude, watermarkText, uploadedById));
    }

    public void notifyUpload(String jobId, String objectName, Double latitude, Double longitude,
                             String watermarkText, UUID uploadedById) throws Exception {
        ImageJob job = new ImageJob();
        job.setId(UUID.fromString(jobId));
        job.setStatus(ImageJobStatus.PENDING.name());
        job.setOriginalName(objectName);
        job.setOriginalSize(0);
        job.setUploadedBy(uploadedById);
        imageJobRepository.save(job);

        submitAsyncAfterCommit(() -> jobProcessor.processObjectAsync(jobId, objectName, latitude, longitude, watermarkText, uploadedById));
    }

    private void submitAsyncAfterCommit(Runnable task) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    task.run();
                }
            });
        } else {
            task.run();
        }
    }

    public JobStatusResponse getJobStatus(String jobId, UUID uploadedById) {
        ImageJob job = imageJobRepository.findByIdAndUploadedBy(UUID.fromString(jobId), uploadedById);
        if (job == null) {
            throw new IllegalArgumentException("Không tìm thấy job nén");
        }
        ImageResponse image = null;
        if (job.getImageId() != null) {
            CompressedImage entity = imageRepository.findById(job.getImageId())
                    .orElse(null);
            if (entity != null) {
                image = toResponse(entity);
            }
        }
        return new JobStatusResponse(job.getId(), job.getStatus(), job.getErrorMessage(), image);
    }

    public ImageResponse doCompress(InputStream inputStream, String originalName, long originalSize,
                                     Double latitude, Double longitude, String watermarkText, UUID uploadedById) {
        try {
            byte[] fileBytes = inputStream.readAllBytes();
            BufferedImage original = ImageIO.read(new ByteArrayInputStream(fileBytes));
            if (original == null) {
                throw new IllegalArgumentException("Không thể đọc file ảnh: " + originalName);
            }

            int orientation = extractOrientation(new ByteArrayInputStream(fileBytes));
            original = applyOrientation(original, orientation);

            Double[] gps = extractGps(new ByteArrayInputStream(fileBytes));
            if (latitude == null && gps[0] != null) latitude = gps[0];
            if (longitude == null && gps[1] != null) longitude = gps[1];

            BufferedImage withWatermark = drawWatermark(original, watermarkText);
            BufferedImage resized = resizeImage(withWatermark);

            CompressionResult result = chooseBest(resized, preferredFormat.toUpperCase());
            String outFormat = result.format();
            String outExt = extensionFor(outFormat);
            byte[] compressedBytes = result.bytes();

            log.info(
                "Compressed image format={} quality={} ssim={} originalSize={} compressedSize={}",
                outFormat, result.quality(), result.ssim(), originalSize, compressedBytes.length
            );
            String fileName = UUID.randomUUID() + "." + outExt;
            String storagePathResult;
            String originalPathResult = null;

            Path storeDir = null;
            if (!"minio".equalsIgnoreCase(storageType)) {
                storeDir = Paths.get(storagePath);
                if (!Files.exists(storeDir)) {
                    Files.createDirectories(storeDir);
                }
            }

            if ("minio".equalsIgnoreCase(storageType)) {
                objectStorageService.ensureBucketExists(imageBucket);
                try (InputStream compressedStream = new ByteArrayInputStream(compressedBytes)) {
                    objectStorageService.uploadObject(
                        imageBucket, fileName, compressedStream, compressedBytes.length,
                        contentTypeForFormat(outFormat)
                    );
                }
                storagePathResult = fileName;
            } else {
                assert storeDir != null;
                Path target = storeDir.resolve(fileName);
                Files.write(target, compressedBytes);
                storagePathResult = target.toString();
            }

            if (preserveOriginal) {
                String originalExt = guessExtension(originalName);
                String originalFileName = UUID.randomUUID() + "." + originalExt;
                if ("minio".equalsIgnoreCase(storageType)) {
                    objectStorageService.uploadObject(
                        imageBucket, originalFileName, new ByteArrayInputStream(fileBytes), originalSize,
                        contentTypeForExtension(originalExt)
                    );
                    originalPathResult = originalFileName;
                } else {
                    assert storeDir != null;
                    Path originalTarget = storeDir.resolve(originalFileName);
                    Files.write(originalTarget, fileBytes);
                    originalPathResult = originalTarget.toString();
                }
            }

            CompressedImage entity = new CompressedImage();
            entity.setOriginalName(originalName);
            entity.setOriginalSize(originalSize);
            entity.setCompressedSize(compressedBytes.length);
            entity.setFormat(outExt.toUpperCase());
            entity.setWidth(resized.getWidth());
            entity.setHeight(resized.getHeight());
            entity.setLatitude(latitude);
            entity.setLongitude(longitude);
            entity.setStoragePath(storagePathResult);
            entity.setOriginalPath(originalPathResult);
            entity.setUploadedBy(uploadedById);

            CompressedImage saved = imageRepository.save(entity);

            String url = "/api/v1/images/" + saved.getId() + "/content";
            String originalUrl = originalPathResult != null ? "/api/v1/images/" + saved.getId() + "/original" : null;
            return new ImageResponse(saved.getId(), url, originalUrl, saved.getOriginalName(),
                saved.getOriginalSize(), saved.getCompressedSize(), saved.getFormat(),
                saved.getWidth(), saved.getHeight(), saved.getLatitude(), saved.getLongitude(),
                saved.getCreatedAt());
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException("Lỗi xử lý ảnh: " + e.getMessage(), e);
        }
    }

    public List<ImageResponse> listByUser(UUID uploadedById) {
        return imageRepository.findByUploadedByOrderByCreatedAtDesc(uploadedById).stream()
            .map(this::toResponse).toList();
    }

    public ImageResponse getById(UUID id, UUID uploadedById, String role) {
        CompressedImage entity = imageRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy ảnh"));
        boolean isAdmin = role != null && role.equals("ADMIN");
        boolean isOwner = entity.getUploadedBy().equals(uploadedById);
        if (!isAdmin && !isOwner) {
            throw new IllegalArgumentException("Không có quyền xem ảnh này");
        }
        return toResponse(entity);
    }

    public void delete(UUID id, UUID uploadedById, String role) {
        CompressedImage entity = imageRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy ảnh"));
        boolean isAdmin = role != null && role.equals("ADMIN");
        boolean isOwner = entity.getUploadedBy().equals(uploadedById);
        if (!isAdmin && !isOwner) {
            throw new IllegalArgumentException("Không có quyền xóa ảnh này");
        }
        imageRepository.delete(entity);
    }

    public ImageContent loadContent(UUID id, UUID uploadedById, String role) {
        CompressedImage entity = imageRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy ảnh"));
        boolean isAdmin = role != null && role.equals("ADMIN");
        boolean isOwner = entity.getUploadedBy().equals(uploadedById);
        if (!isAdmin && !isOwner) {
            throw new IllegalArgumentException("Không có quyền xem ảnh này");
        }
        try {
            byte[] data;
            if ("minio".equalsIgnoreCase(storageType)) {
                data = objectStorageService.downloadObject(imageBucket, entity.getStoragePath());
            } else {
                data = Files.readAllBytes(Paths.get(entity.getStoragePath()));
            }
            String contentType = contentTypeForFormat(entity.getFormat());
            return new ImageContent(data, contentType);
        } catch (IOException e) {
            throw new RuntimeException("Không đọc được file ảnh: " + e.getMessage(), e);
        } catch (Exception e) {
            throw new RuntimeException("Không đọc được file ảnh: " + e.getMessage(), e);
        }
    }

    public ImageContent loadOriginalContent(UUID id, UUID uploadedById, String role) {
        CompressedImage entity = imageRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy ảnh"));
        boolean isAdmin = role != null && role.equals("ADMIN");
        boolean isOwner = entity.getUploadedBy().equals(uploadedById);
        if (!isAdmin && !isOwner) {
            throw new IllegalArgumentException("Không có quyền xem ảnh này");
        }
        if (entity.getOriginalPath() == null) {
            throw new IllegalArgumentException("Ảnh gốc không còn lưu trữ");
        }
        try {
            byte[] data;
            if ("minio".equalsIgnoreCase(storageType)) {
                data = objectStorageService.downloadObject(imageBucket, entity.getOriginalPath());
            } else {
                data = Files.readAllBytes(Paths.get(entity.getOriginalPath()));
            }
            String contentType = contentTypeForExtension(guessExtension(entity.getOriginalName()));
            return new ImageContent(data, contentType);
        } catch (IOException e) {
            throw new RuntimeException("Không đọc được file ảnh gốc: " + e.getMessage(), e);
        } catch (Exception e) {
            throw new RuntimeException("Không đọc được file ảnh gốc: " + e.getMessage(), e);
        }
    }

    public record ImageContent(byte[] data, String contentType) {}

    public record CompressionResult(String format, float quality, byte[] bytes, double ssim) {}

    private CompressionResult chooseBest(BufferedImage source, String preferred) throws IOException {
        List<Candidate> candidates = buildCandidates(preferred);
        if (candidates.isEmpty()) {
            throw new IOException("Không có mã hóa viên nào khả dụng cho định dạng: " + preferred);
        }

        CompressionResult bestAccepted = null;
        CompressionResult bestOverall = null;

        for (Candidate candidate : candidates) {
            byte[] bytes;
            try {
                bytes = encodeImage(source, candidate.format(), candidate.quality(), candidate.lossless());
            } catch (Exception e) {
                log.warn("Không thể mã hóa ảnh sang {} với chất lượng {}: {}", candidate.format(), candidate.quality(), e.getMessage());
                continue;
            }
            if (bytes == null || bytes.length == 0) {
                continue;
            }

            double score = 0;
            if (candidate.lossless()) {
                score = 1.0;
            } else {
                try (var input = new ByteArrayInputStream(bytes)) {
                    BufferedImage decoded = ImageIO.read(input);
                    if (decoded != null) {
                        score = ImageQuality.ssim(source, decoded);
                    }
                } catch (Exception e) {
                    log.warn("Không thể đánh giá chất lượng ảnh {}: {}", candidate.format(), e.getMessage());
                }
            }

            CompressionResult result = new CompressionResult(candidate.format(), candidate.quality(), bytes, score);
            if (bestOverall == null || score > bestOverall.ssim()) {
                bestOverall = result;
            }
            if (minSsim > 0 && score + 1e-9 >= minSsim) {
                if (bestAccepted == null || bytes.length < bestAccepted.bytes().length) {
                    bestAccepted = result;
                }
            }
        }

        return bestAccepted != null ? bestAccepted : bestOverall;
    }

    private List<Candidate> buildCandidates(String preferred) {
        List<Candidate> candidates = new ArrayList<>();
        boolean webp = hasWriter("WEBP");
        boolean jpeg = hasWriter("JPEG");
        boolean avif = hasWriter("AVIF");

        switch (preferred) {
            case "AVIF" -> {
                if (avif) {
                    candidates.add(new Candidate("AVIF", avifQuality, false));
                    if (losslessAvif) {
                        candidates.add(new Candidate("AVIF", 1.0f, true));
                    }
                }
                if (webp) {
                    candidates.add(new Candidate("WEBP", webpQuality, false));
                    candidates.add(new Candidate("WEBP", clamp(webpQuality - 0.05f), false));
                    candidates.add(new Candidate("WEBP", clamp(webpQuality - 0.10f), false));
                }
                if (jpeg) {
                    candidates.add(new Candidate("JPEG", jpegQuality, false));
                }
            }
            case "WEBP" -> {
                if (webp) {
                    candidates.add(new Candidate("WEBP", webpQuality, false));
                    candidates.add(new Candidate("WEBP", clamp(webpQuality - 0.05f), false));
                    candidates.add(new Candidate("WEBP", clamp(webpQuality - 0.10f), false));
                    if (losslessWebp) {
                        candidates.add(new Candidate("WEBP", 1.0f, true));
                    }
                }
                if (jpeg) {
                    candidates.add(new Candidate("JPEG", jpegQuality, false));
                }
            }
            case "JPEG" -> {
                candidates.add(new Candidate("JPEG", jpegQuality, false));
                if (jpegtranEnabled) {
                    candidates.add(new Candidate("JPEG", 1.0f, true));
                }
            }
            default -> {
                if (webp) {
                    candidates.add(new Candidate("WEBP", webpQuality, false));
                    candidates.add(new Candidate("WEBP", clamp(webpQuality - 0.05f), false));
                    candidates.add(new Candidate("WEBP", clamp(webpQuality - 0.10f), false));
                    if (losslessWebp) {
                        candidates.add(new Candidate("WEBP", 1.0f, true));
                    }
                }
                if (jpeg) {
                    candidates.add(new Candidate("JPEG", jpegQuality, false));
                }
                if (jpegxlEnabled) {
                    candidates.add(new Candidate("JXL", 1.0f, true));
                }
                if (losslessPng && oxipngEnabled) {
                    candidates.add(new Candidate("PNG", 1.0f, true));
                }
            }
        }

        return candidates;
    }

    private boolean hasWriter(String formatName) {
        return ImageIO.getImageWritersByFormatName(formatName).hasNext();
    }

    private static float clamp(float value) {
        return Math.max(0.1f, Math.min(1.0f, value));
    }

    private static String extensionFor(String formatName) {
        return switch (formatName.toUpperCase()) {
            case "AVIF" -> "avif";
            case "WEBP" -> "webp";
            case "JXL" -> "jxl";
            case "PNG" -> "png";
            default -> "jpg";
        };
    }

    private record Candidate(String format, float quality, boolean lossless) {
    }

    private String contentTypeForFormat(String format) {
        return switch (format.toUpperCase()) {
            case "AVIF" -> "image/avif";
            case "WEBP" -> "image/webp";
            case "JXL" -> "image/jxl";
            case "PNG" -> "image/png";
            default -> "image/jpeg";
        };
    }

    private String contentTypeForExtension(String ext) {
        return switch (ext.toLowerCase()) {
            case "png" -> "image/png";
            case "webp" -> "image/webp";
            case "avif" -> "image/avif";
            case "jxl" -> "image/jxl";
            case "gif" -> "image/gif";
            case "bmp" -> "image/bmp";
            default -> "image/jpeg";
        };
    }

    private ImageResponse toResponse(CompressedImage e) {
        String originalUrl = e.getOriginalPath() != null
            ? "/api/v1/images/" + e.getId() + "/original"
            : null;
        return new ImageResponse(e.getId(), "/api/v1/images/" + e.getId() + "/content", originalUrl,
            e.getOriginalName(), e.getOriginalSize(), e.getCompressedSize(), e.getFormat(),
            e.getWidth(), e.getHeight(), e.getLatitude(), e.getLongitude(), e.getCreatedAt());
    }

    private String guessExtension(String fileName) {
        if (fileName == null || !fileName.contains(".")) return "jpg";
        return fileName.substring(fileName.lastIndexOf('.') + 1);
    }

    private Double[] extractGps(java.io.InputStream input) throws Exception {
        Double[] result = {null, null};
        Metadata metadata = ImageMetadataReader.readMetadata(input);
        GpsDirectory gps = metadata.getFirstDirectoryOfType(GpsDirectory.class);
        if (gps != null) {
            var geo = gps.getGeoLocation();
            if (geo != null) {
                result[0] = geo.getLatitude();
                result[1] = geo.getLongitude();
            }
        }
        return result;
    }

    private BufferedImage drawWatermark(BufferedImage image, String text) {
        if (text == null || text.isBlank()) return image;
        BufferedImage result = new BufferedImage(image.getWidth(), image.getHeight(), BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = result.createGraphics();
        try {
            g.drawImage(image, 0, 0, null);
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            Font font = new Font("SansSerif", Font.BOLD, Math.max(20, image.getWidth() / 20));
            g.setFont(font);
            g.setColor(new Color(255, 255, 255, 180));
            g.setStroke(new BasicStroke(3));
            g.setColor(new Color(0, 0, 0, 120));
            g.drawString(text, image.getWidth() - g.getFontMetrics().stringWidth(text) - 20, 50);
            g.setColor(new Color(255, 255, 255, 180));
            g.drawString(text, image.getWidth() - g.getFontMetrics().stringWidth(text) - 20, 50);
        } finally {
            g.dispose();
        }
        return result;
    }

    private BufferedImage resizeImage(BufferedImage image) {
        Scalr.Method method = parseResizeMethod(resizeMethod);
        return Scalr.resize(image, method, Scalr.Mode.AUTOMATIC, maxWidth, maxHeight);
    }

    private Scalr.Method parseResizeMethod(String method) {
        return switch (method.toUpperCase()) {
            case "ULTRA_QUALITY" -> Scalr.Method.ULTRA_QUALITY;
            case "QUALITY" -> Scalr.Method.QUALITY;
            case "BALANCED" -> Scalr.Method.BALANCED;
            case "SPEED" -> Scalr.Method.SPEED;
            case "ULTRA_SPEED" -> Scalr.Method.SPEED;
            case "AUTOMATIC" -> Scalr.Method.AUTOMATIC;
            case "LANCZOS3" -> Scalr.Method.QUALITY;
            case "BICUBIC" -> Scalr.Method.BALANCED;
            case "BILINEAR" -> Scalr.Method.BALANCED;
            default -> Scalr.Method.QUALITY;
        };
    }

    private byte[] encodeImage(BufferedImage image, String formatName, float quality, boolean lossless) throws IOException {
        // Lossless WebP qua libvips (nếu có)
        if ("WEBP".equalsIgnoreCase(formatName) && lossless && vipsImageCompressor.isAvailable()) {
            try {
                return vipsImageCompressor.compressWebp(image, quality, true);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("libvips bị gián đoạn: " + e.getMessage(), e);
            } catch (Exception e) {
                log.warn("libvips nén WebP lossless thất bại, fallback Java2D: {}", e.getMessage());
            }
        }

        // Lossless PNG qua oxipng
        if ("PNG".equalsIgnoreCase(formatName) && lossless && oxipngCompressor.isAvailable()) {
            try {
                return oxipngCompressor.compressPngLossless(image);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("oxipng bị gián đoạn: " + e.getMessage(), e);
            } catch (Exception e) {
                log.warn("oxipng nén PNG lossless thất bại: {}", e.getMessage());
            }
        }

        // Lossless JPEG XL qua cjxl
        if ("JXL".equalsIgnoreCase(formatName) && jpegxlCompressor.isAvailable()) {
            try {
                return jpegxlCompressor.compressJxlLossless(image);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("cjxl bị gián đoạn: " + e.getMessage(), e);
            } catch (Exception e) {
                log.warn("cjxl nén JXL lossless thất bại: {}", e.getMessage());
            }
        }

        // Lossless JPEG qua jpegtran
        if ("JPEG".equalsIgnoreCase(formatName) && lossless && jpegtranCompressor.isAvailable()) {
            try {
                return jpegtranCompressor.compressJpegLossless(image);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("jpegtran bị gián đoạn: " + e.getMessage(), e);
            } catch (Exception e) {
                log.warn("jpegtran nén JPEG lossless thất bại: {}", e.getMessage());
            }
        }

        // Lossy WebP qua libvips (nếu có)
        if ("WEBP".equalsIgnoreCase(formatName) && !lossless && vipsImageCompressor.isAvailable()) {
            try {
                return vipsImageCompressor.compressWebp(image, quality, false);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("libvips bị gián đoạn: " + e.getMessage(), e);
            } catch (Exception e) {
                log.warn("libvips nén WebP thất bại, fallback Java2D: {}", e.getMessage());
            }
        }

        BufferedImage toWrite;
        if ("JPEG".equalsIgnoreCase(formatName)) {
            toWrite = flattenAlpha(image);
        } else if ("WEBP".equalsIgnoreCase(formatName)) {
            toWrite = toArgb(image);
        } else {
            toWrite = image;
        }

        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName(formatName);
        if (!writers.hasNext()) {
            throw new IOException("Không tìm thấy mã hóa viên cho định dạng: " + formatName);
        }

        ImageWriter writer = writers.next();
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream();
             ImageOutputStream ios = ImageIO.createImageOutputStream(baos)) {
            writer.setOutput(ios);
            ImageWriteParam param = writer.getDefaultWriteParam();

            if (param.canWriteCompressed()) {
                param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
                String[] types = param.getCompressionTypes();
                if (types != null && types.length > 0) {
                    param.setCompressionType(types[0]);
                }
                if ("WEBP".equalsIgnoreCase(formatName) && lossless) {
                    param.setCompressionQuality(1.0f);
                } else {
                    param.setCompressionQuality(quality);
                }
            }
            writer.write(null, new IIOImage(toWrite, null, null), param);
            ios.flush();
            writer.dispose();
            return baos.toByteArray();
        }
    }

    private BufferedImage flattenAlpha(BufferedImage image) {
        if (image.getType() == BufferedImage.TYPE_INT_RGB
            || image.getType() == BufferedImage.TYPE_3BYTE_BGR) {
            return image;
        }
        BufferedImage rgb = new BufferedImage(image.getWidth(), image.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = rgb.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setColor(Color.WHITE);
            g.fillRect(0, 0, image.getWidth(), image.getHeight());
            g.drawImage(image, 0, 0, null);
        } finally {
            g.dispose();
        }
        return rgb;
    }

    private static BufferedImage toArgb(BufferedImage image) {
        if (image.getType() == BufferedImage.TYPE_INT_ARGB) {
            return image;
        }
        BufferedImage argb = new BufferedImage(image.getWidth(), image.getHeight(), BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = argb.createGraphics();
        try {
            g.drawImage(image, 0, 0, null);
        } finally {
            g.dispose();
        }
        return argb;
    }

    private int extractOrientation(java.io.InputStream input) throws Exception {
        Metadata metadata = ImageMetadataReader.readMetadata(input);
        ExifDirectoryBase exif = metadata.getFirstDirectoryOfType(ExifDirectoryBase.class);
        if (exif != null) {
            try {
                return exif.getInt(ExifDirectoryBase.TAG_ORIENTATION);
            } catch (Exception ignored) {
            }
        }
        return 1;
    }

    private BufferedImage applyOrientation(BufferedImage image, int orientation) {
        switch (orientation) {
            case 2:
                return flip(image, true, false);
            case 3:
                return rotate(image, 180);
            case 4:
                return flip(image, false, true);
            case 5:
                return flip(rotate(image, 90), true, false);
            case 6:
                return rotate(image, 90);
            case 7:
                return flip(rotate(image, -90), true, false);
            case 8:
                return rotate(image, -90);
            default:
                return image;
        }
    }

    private BufferedImage rotate(BufferedImage image, int degrees) {
        int w = image.getWidth();
        int h = image.getHeight();
        boolean swap = Math.abs(degrees) == 90;
        int nw = swap ? h : w;
        int nh = swap ? w : h;
        BufferedImage rotated = new BufferedImage(nw, nh, image.getType());
        Graphics2D g = rotated.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.translate((double) (nw - w) / 2, (double) (nh - h) / 2);
            g.rotate(Math.toRadians(degrees), w / 2.0, h / 2.0);
            g.drawImage(image, 0, 0, null);
        } finally {
            g.dispose();
        }
        return rotated;
    }

    private BufferedImage flip(BufferedImage image, boolean horizontal, boolean vertical) {
        int w = image.getWidth();
        int h = image.getHeight();
        BufferedImage flipped = new BufferedImage(w, h, image.getType());
        Graphics2D g = flipped.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            if (horizontal && vertical) {
                g.rotate(Math.PI, w / 2.0, h / 2.0);
            } else if (horizontal) {
                g.scale(-1, 1);
                g.translate(-w, 0);
            } else if (vertical) {
                g.scale(1, -1);
                g.translate(0, -h);
            }
            g.drawImage(image, 0, 0, null);
        } finally {
            g.dispose();
        }
        return flipped;
    }
}
