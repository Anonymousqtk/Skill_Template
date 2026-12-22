package com.example.imagecompress.image.application;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import javax.imageio.ImageIO;

@Slf4j
@Component
public class OxipngCompressor {

    @Value("${image.oxipng-enabled:false}")
    private boolean oxipngEnabled;

    @Value("${image.oxipng-command:oxipng}")
    private String oxipngCommand;

    public boolean isAvailable() {
        if (!oxipngEnabled) {
            return false;
        }
        try {
            ProcessBuilder pb = new ProcessBuilder(oxipngCommand, "--version");
            pb.redirectErrorStream(true);
            Process p = pb.start();
            p.waitFor();
            return p.exitValue() == 0;
        } catch (Exception e) {
            log.warn("oxipng không khả dụng: {}", e.getMessage());
            return false;
        }
    }

    public byte[] compressPngLossless(BufferedImage source) throws IOException, InterruptedException {
        if (!isAvailable()) {
            throw new IllegalStateException("oxipng không khả dụng");
        }

        Path tmpDir = Files.createTempDirectory("oxipng-");
        Path input = tmpDir.resolve("input.png");
        Path output = tmpDir.resolve("output.png");

        try {
            ImageIO.write(source, "PNG", input.toFile());

            List<String> cmd = new ArrayList<>();
            cmd.add(oxipngCommand);
            cmd.add("--strip");
            cmd.add("safe");
            cmd.add("--alpha");
            cmd.add("preserve");
            cmd.add("--output");
            cmd.add(output.toString());
            cmd.add(input.toString());

            ProcessBuilder pb = new ProcessBuilder(cmd);
            pb.redirectErrorStream(true);
            Process p = pb.start();
            String err = readOutput(p.getInputStream());
            int code = p.waitFor();
            if (code != 0) {
                throw new IOException("oxipng thất bại (code=" + code + "): " + err);
            }

            return Files.readAllBytes(output);
        } finally {
            deleteQuietly(input);
            deleteQuietly(output);
            deleteQuietly(tmpDir);
        }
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
