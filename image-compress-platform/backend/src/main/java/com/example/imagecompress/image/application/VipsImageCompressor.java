package com.example.imagecompress.image.application;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import javax.imageio.ImageIO;

@Slf4j
@Component
public class VipsImageCompressor {

    @Value("${image.vips.enabled:false}")
    private boolean vipsEnabled;

    @Value("${image.vips.command:vips}")
    private String vipsCommand;

    public boolean isAvailable() {
        if (!vipsEnabled) {
            return false;
        }
        try {
            ProcessBuilder pb = new ProcessBuilder(vipsCommand, "--version");
            pb.redirectErrorStream(true);
            Process p = pb.start();
            p.waitFor();
            return p.exitValue() == 0;
        } catch (Exception e) {
            log.warn("libvips không khả dụng: {}", e.getMessage());
            return false;
        }
    }

    public byte[] compressWebp(BufferedImage source, float quality) throws IOException, InterruptedException {
        return compressWebp(source, quality, false);
    }

    public byte[] compressWebp(BufferedImage source, float quality, boolean lossless) throws IOException, InterruptedException {
        if (!isAvailable()) {
            throw new IllegalStateException("libvips không khả dụng");
        }

        Path tmpDir = Files.createTempDirectory("vips-");
        Path input = tmpDir.resolve("input.png");
        Path output = tmpDir.resolve("output.webp");

        try {
            ImageIO.write(source, "PNG", input.toFile());

            List<String> cmd = new ArrayList<>();
            cmd.add(vipsCommand);
            cmd.add("webp_save");
            cmd.add(input.toString());
            cmd.add(output.toString());
            cmd.add("-Q");
            cmd.add(String.valueOf(Math.round(quality * 100)));
            cmd.add("--lossless=" + (lossless ? "true" : "false"));

            ProcessBuilder pb = new ProcessBuilder(cmd);
            pb.redirectErrorStream(true);
            Process p = pb.start();
            String err = readOutput(p.getInputStream());
            int code = p.waitFor();
            if (code != 0) {
                throw new IOException("vips webp_save thất bại (code=" + code + "): " + err);
            }

            return Files.readAllBytes(output);
        } finally {
            deleteQuietly(input);
            deleteQuietly(output);
            deleteQuietly(tmpDir);
        }
    }

    private String readOutput(InputStream is) throws IOException {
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
