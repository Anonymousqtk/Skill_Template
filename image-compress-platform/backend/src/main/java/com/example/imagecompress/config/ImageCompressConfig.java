package com.example.imagecompress.config;

import io.minio.MinioClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;

@Configuration
@EnableAsync
public class ImageCompressConfig {

    @Bean("image-compress-executor")
    public Executor imageCompressExecutor() {
        ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
        ex.setCorePoolSize(Runtime.getRuntime().availableProcessors());
        ex.setMaxPoolSize(Runtime.getRuntime().availableProcessors() * 2);
        ex.setQueueCapacity(500);
        ex.setThreadNamePrefix("image-compress-");
        ex.initialize();
        return ex;
    }

    @Bean
    public MinioClient minioClient(
            @Value("${minio.endpoint:localhost:9000}") String endpoint,
            @Value("${minio.access-key:minioadmin}") String accessKey,
            @Value("${minio.secret-key:minioadmin}") String secretKey,
            @Value("${minio.secure:false}") boolean secure) {
        String endpointWithScheme = (secure ? "https://" : "http://") + endpoint;
        return MinioClient.builder()
            .endpoint(endpointWithScheme)
            .credentials(accessKey, secretKey)
            .build();
    }
}
