package com.example.imagecompress.image.application;

import java.awt.image.BufferedImage;

public final class ImageQuality {

    private static final int BLOCK = 8;
    private static final double C1 = Math.pow(0.01 * 255, 2);
    private static final double C2 = Math.pow(0.03 * 255, 2);

    private ImageQuality() {
    }

    public static double ssim(BufferedImage left, BufferedImage right) {
        if (left == null || right == null) {
            return 0;
        }

        int width = Math.min(left.getWidth(), right.getWidth());
        int height = Math.min(left.getHeight(), right.getHeight());
        if (width <= 0 || height <= 0) {
            return 0;
        }

        double[] a = toGray(left, width, height);
        double[] b = toGray(right, width, height);

        double total = 0;
        long count = 0;

        for (int y = 0; y + BLOCK <= height; y += BLOCK) {
            for (int x = 0; x + BLOCK <= width; x += BLOCK) {
                total += blockSsim(a, b, width, x, y);
                count++;
            }
        }

        if (count == 0) {
            return globalSsim(a, b, width, height);
        }
        return total / count;
    }

    private static double blockSsim(double[] a, double[] b, int width, int x, int y) {
        double sumX = 0;
        double sumY = 0;
        double sumXX = 0;
        double sumYY = 0;
        double sumXY = 0;

        for (int dy = 0; dy < BLOCK; dy++) {
            int index = (y + dy) * width + x;
            for (int dx = 0; dx < BLOCK; dx++, index++) {
                double vx = a[index];
                double vy = b[index];
                sumX += vx;
                sumY += vy;
                sumXX += vx * vx;
                sumYY += vy * vy;
                sumXY += vx * vy;
            }
        }

        int pixels = BLOCK * BLOCK;
        double meanX = sumX / pixels;
        double meanY = sumY / pixels;
        double varX = sumXX / pixels - meanX * meanX;
        double varY = sumYY / pixels - meanY * meanY;
        double covariance = sumXY / pixels - meanX * meanY;

        double numerator = (2 * meanX * meanY + C1) * (2 * covariance + C2);
        double denominator = (meanX * meanX + meanY * meanY + C1) * (varX + varY + C2);
        return denominator == 0 ? 1 : numerator / denominator;
    }

    private static double globalSsim(double[] a, double[] b, int width, int height) {
        int pixels = width * height;
        double sumX = 0;
        double sumY = 0;
        double sumXX = 0;
        double sumYY = 0;
        double sumXY = 0;

        for (int i = 0; i < pixels; i++) {
            double vx = a[i];
            double vy = b[i];
            sumX += vx;
            sumY += vy;
            sumXX += vx * vx;
            sumYY += vy * vy;
            sumXY += vx * vy;
        }

        double meanX = sumX / pixels;
        double meanY = sumY / pixels;
        double varX = sumXX / pixels - meanX * meanX;
        double varY = sumYY / pixels - meanY * meanY;
        double covariance = sumXY / pixels - meanX * meanY;

        double numerator = (2 * meanX * meanY + C1) * (2 * covariance + C2);
        double denominator = (meanX * meanX + meanY * meanY + C1) * (varX + varY + C2);
        return denominator == 0 ? 1 : numerator / denominator;
    }

    private static double[] toGray(BufferedImage image, int width, int height) {
        double[] gray = new double[width * height];
        for (int y = 0; y < height; y++) {
            int row = y * width;
            for (int x = 0; x < width; x++) {
                int argb = image.getRGB(x, y);
                int red = (argb >> 16) & 0xff;
                int green = (argb >> 8) & 0xff;
                int blue = argb & 0xff;
                gray[row + x] = 0.299 * red + 0.587 * green + 0.114 * blue;
            }
        }
        return gray;
    }
}