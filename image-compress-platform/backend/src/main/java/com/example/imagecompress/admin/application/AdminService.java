package com.example.imagecompress.admin.application;

import com.example.imagecompress.auth.domain.User;
import com.example.imagecompress.auth.infrastructure.UserRepository;
import com.example.imagecompress.image.domain.CompressedImage;
import com.example.imagecompress.image.infrastructure.ImageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminService {

    private final UserRepository userRepository;
    private final ImageRepository imageRepository;

    public List<User> listUsers() {
        return userRepository.findAll();
    }

    public User changeRole(UUID userId, User.Role role) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng"));
        user.setRole(role);
        return userRepository.save(user);
    }

    public List<CompressedImage> listAllImages() {
        return imageRepository.findAllByOrderByCreatedAtDesc();
    }
}
