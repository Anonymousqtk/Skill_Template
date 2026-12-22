package com.example.imagecompress.image.api;

import com.example.imagecompress.image.api.dto.ImageResponse;
import com.example.imagecompress.image.api.dto.JobStatusResponse;
import com.example.imagecompress.image.application.ImageService;
import com.example.imagecompress.image.storage.ObjectStorageService;
import com.example.imagecompress.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/images")
@RequiredArgsConstructor
public class ImageController {

    private final ImageService imageService;
    private final ObjectStorageService objectStorageService;
    @Value("${image.bucket:imagecompress}")
    private String imageBucket;

    @PostMapping
    public ResponseEntity<ImageResponse> upload(@RequestParam("file") MultipartFile file,
                                                @RequestParam(value = "latitude", required = false) Double latitude,
                                                @RequestParam(value = "longitude", required = false) Double longitude,
                                                @RequestParam(value = "watermarkText", required = false) String watermarkText,
                                                @AuthenticationPrincipal UserDetailsImpl userDetails) {
        ImageResponse response = imageService.compressAndStore(file, latitude, longitude, watermarkText, userDetails.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/async")
    public ResponseEntity<Map<String, String>> uploadAsync(@RequestParam("file") MultipartFile file,
                                                           @RequestParam(value = "latitude", required = false) Double latitude,
                                                           @RequestParam(value = "longitude", required = false) Double longitude,
                                                           @RequestParam(value = "watermarkText", required = false) String watermarkText,
                                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        String jobId = UUID.randomUUID().toString();
        imageService.createJobAndCompressAsync(jobId, file, latitude, longitude, watermarkText, userDetails.getId());
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(Map.of("jobId", jobId));
    }

    @GetMapping("/presigned-put")
    public ResponseEntity<Map<String, String>> presignedPut(@RequestParam("objectName") String objectName,
                                                            @RequestParam(value = "expires", required = false) Integer expires,
                                                            @AuthenticationPrincipal UserDetailsImpl userDetails) throws Exception {
        String url = objectStorageService.generatePresignedPutUrl(imageBucket, objectName, expires);
        return ResponseEntity.ok(Map.of("url", url, "objectName", objectName));
    }

    @PostMapping("/notify-upload")
    public ResponseEntity<Map<String, String>> notifyUpload(@RequestParam("objectName") String objectName,
                                                            @RequestParam(value = "latitude", required = false) Double latitude,
                                                            @RequestParam(value = "longitude", required = false) Double longitude,
                                                            @RequestParam(value = "watermarkText", required = false) String watermarkText,
                                                            @AuthenticationPrincipal UserDetailsImpl userDetails) throws Exception {
        String jobId = UUID.randomUUID().toString();
        imageService.notifyUpload(jobId, objectName, latitude, longitude, watermarkText, userDetails.getId());
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(Map.of("jobId", jobId));
    }

    @GetMapping("/jobs/{jobId}")
    public ResponseEntity<JobStatusResponse> jobStatus(@PathVariable String jobId,
                                                       @AuthenticationPrincipal UserDetailsImpl userDetails) {
        JobStatusResponse status = imageService.getJobStatus(jobId, userDetails.getId());
        return ResponseEntity.ok(status);
    }

    @GetMapping
    public ResponseEntity<List<ImageResponse>> list(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<ImageResponse> images = imageService.listByUser(userDetails.getId());
        return ResponseEntity.ok(images);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ImageResponse> get(@PathVariable UUID id,
                                             @AuthenticationPrincipal UserDetailsImpl userDetails) {
        ImageResponse response = imageService.getById(id, userDetails.getId(), userDetails.getRole());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/content")
    public ResponseEntity<byte[]> content(@PathVariable UUID id,
                                          @AuthenticationPrincipal UserDetailsImpl userDetails) {
        ImageService.ImageContent content = imageService.loadContent(id, userDetails.getId(), userDetails.getRole());
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(content.contentType()))
            .body(content.data());
    }

    @GetMapping("/{id}/original")
    public ResponseEntity<byte[]> original(@PathVariable UUID id,
                                           @AuthenticationPrincipal UserDetailsImpl userDetails) {
        ImageService.ImageContent content = imageService.loadOriginalContent(id, userDetails.getId(), userDetails.getRole());
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(content.contentType()))
            .body(content.data());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id,
                                       @AuthenticationPrincipal UserDetailsImpl userDetails) {
        imageService.delete(id, userDetails.getId(), userDetails.getRole());
        return ResponseEntity.noContent().build();
    }
}
