package com.example.imagecompress.image.application;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import javax.imageio.ImageIO;
import javax.imageio.stream.ImageOutputStream;

@Slf4j
@Component
public class JpegtranCompressor {

    @Value("${image.jpegtran-enabled:false}")
    private boolean jpegtranEnabled;

    @Value("${image.jpegtran-command:jpegtran}")
    private String jpegtranCommand;

    @Value("${image.jpeg-quality:0.95f}")
    private float jpegQuality;

    public boolean isAvailable() {
        if (!jpegtranEnabled) {
            return false;
        }
        try {
            ProcessBuilder pb = new ProcessBuilder(jpegtranCommand, "-version");
            pb.redirectErrorStream(true);
            Process p = pb.start();
            p.waitFor();
            return p.exitValue() == 0;
        } catch (Exception e) {
            log.warn("jpegtran không khả dụng: {}", e.getMessage());
            return false;
        }
    }

    public byte[] compressJpegLossless(BufferedImage source) throws IOException, InterruptedException {
        if (!isAvailable()) {
            throw new IllegalStateException("jpegtran không khả dụng");
        }

        Path tmpDir = Files.createTempDirectory("jpegtran-");
        Path input = tmpDir.resolve("input.jpg");
        Path output = tmpDir.resolve("output.jpg");

        try {
            // Ghi ảnh ra JPEG với chất lượng cao trước (đã mất một chút so với gốc, nhưng jpegtran sẽ không mất thêm)
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            try (ImageOutputStream ios = ImageIO.createImageOutputStream(baos)) {
                var writers = ImageIO.getImageWritersByFormatName("JPEG");
                if (!writers.hasNext()) {
                    throw new IOException("Không tìm thấy mã hóa viên JPEG");
                }
                var writer = writers.next();
                try {
                    writer.setOutput(ios);
                    var param = writer.getDefaultWriteParam();
                    if (param.canWriteCompressed()) {
                        param.setCompressionMode(javax.imageio.ImageWriteParam.MODE_EXPLICIT);
                        param.setCompressionQuality(jpegQuality);
                    }
                    BufferedImage toWrite = flattenAlpha(source);
                    writer.write(null, new javax.imageio.IIOImage(toWrite, null, null), param);
                    ios.flush();
                } finally {
                    writer.dispose();
                }
            }

            Files.write(input, baos.toByteArray());

            List<String> cmd = new ArrayList<>();
            cmd.add(jpegtranCommand);
            cmd.add("-copy");
            cmd.add("none");
            cmd.add("-optimize");
            cmd.add("-outfile");
            cmd.add(output.toString());
            cmd.add(input.toString());

            ProcessBuilder pb = new ProcessBuilder(cmd);
            pb.redirectErrorStream(true);
            Process p = pb.start();
            String err = readOutput(p.getInputStream());
            int code = p.waitFor();
            if (code != 0) {
                throw new IOException("jpegtran thất bại (code=" + code + "): " + err);
            }

            return Files.readAllBytes(output);
        } finally {
            deleteQuietly(input);
            deleteQuietly(output);
            deleteQuietly(tmpDir);
        }
    }

    private BufferedImage flattenAlpha(BufferedImage image) {
        if (image.getType() == java.awt.image.BufferedImage.TYPE_INT_RGB
            || image.getType() == java.awt.image.BufferedImage.TYPE_3BYTE_BGR) {
            return image;
        }
        BufferedImage rgb = new BufferedImage(image.getWidth(), image.getHeight(), java.awt.image.BufferedImage.TYPE_INT_RGB);
        var g = rgb.createGraphics();
        try {
            g.setColor(java.awt.Color.WHITE);
            g.fillRect(0, 0, image.getWidth(), image.getHeight());
            g.drawImage(image, 0, 0, null);
        } finally {
            g.dispose();
        }
        return rgb;
    }

    private String readOutput(java.io.InputStream is) throws IOException {
        StringBuilder sb = new StringBuilder();
        int b;
        while ((b = is.read()) != -1) {
            sb.append((char) b);
        }
        return sb.toString();
    }

    private void deleteQuietly(Path path) {
        try {
            if (path != null) {
                Files.deleteIfExists(path);
            }
        } catch (IOException ignored) {
        }
    }
}
