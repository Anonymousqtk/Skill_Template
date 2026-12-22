package com.example.imagecompress.image.application;

import com.example.imagecompress.image.api.dto.ImageResponse;
import com.example.imagecompress.image.domain.CompressedImage;
import com.example.imagecompress.image.infrastructure.ImageJobRepository;
import com.example.imagecompress.image.infrastructure.ImageRepository;
import com.example.imagecompress.image.storage.ObjectStorageService;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ImageServiceCompressionTest {

    @Test
    void compressesToWebPWhenItMeetsTheSsimThreshold() throws Exception {
        ImageRepository repository = mock(ImageRepository.class);
        when(repository.save(any())).thenAnswer(invocation -> {
            CompressedImage image = invocation.getArgument(0);
            if (image.getId() == null) {
                image.setId(UUID.randomUUID());
            }
            return image;
        });
        ImageJobRepository jobRepository = mock(ImageJobRepository.class);
        ObjectStorageService objectStorageService = mock(ObjectStorageService.class);
        VipsImageCompressor vipsImageCompressor = new VipsImageCompressor();

        ImageService service = new ImageService(repository, jobRepository, objectStorageService,
            vipsImageCompressor, null);
        Path storage = Files.createTempDirectory("image-service-test-");
        ReflectionTestUtils.setField(service, "storagePath", storage.toString());
        ReflectionTestUtils.setField(service, "maxWidth", 1920);
        ReflectionTestUtils.setField(service, "maxHeight", 1920);
        ReflectionTestUtils.setField(service, "jpegQuality", 0.95f);
        ReflectionTestUtils.setField(service, "webpQuality", 0.90f);
        ReflectionTestUtils.setField(service, "avifQuality", 0.90f);
        ReflectionTestUtils.setField(service, "minSsim", 0.97);
        ReflectionTestUtils.setField(service, "preferredFormat", "WEBP");
        ReflectionTestUtils.setField(service, "resizeMethod", "QUALITY");
        ReflectionTestUtils.setField(service, "losslessWebp", false);
        ReflectionTestUtils.setField(service, "preserveOriginal", false);

        byte[] source = encodeTestImage();
        MockMultipartFile file = new MockMultipartFile("file", "test.jpg", "image/jpeg", source);

        ImageResponse response = service.compressAndStore(file, null, null, null, UUID.randomUUID());

        assertEquals("WEBP", response.getFormat());
        assertTrue(response.getCompressedSize() < response.getOriginalSize());
        assertTrue(response.getWidth() <= 1920);
        assertTrue(response.getHeight() <= 1920);

        var saved = org.mockito.ArgumentCaptor.forClass(CompressedImage.class);
        org.mockito.Mockito.verify(repository).save(saved.capture());
        assertTrue(Files.exists(Path.of(saved.getValue().getStoragePath())));
    }

    private byte[] encodeTestImage() throws Exception {
        BufferedImage image = new BufferedImage(1200, 900, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        try {
            g.setColor(new Color(240, 240, 240));
            g.fillRect(0, 0, image.getWidth(), image.getHeight());
            for (int x = 0; x < image.getWidth(); x += 24) {
                g.setColor(new Color((x * 7) % 255, 120, (x * 13) % 255));
                g.fillRect(x, 0, 12, image.getHeight());
            }
            g.setColor(Color.BLACK);
            g.drawString("Image compression test", 80, 200);
        } finally {
            g.dispose();
        }
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, "jpg", output);
        return output.toByteArray();
    }
}