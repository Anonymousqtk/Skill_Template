package com.example.imagecompress.admin.api;

import com.example.imagecompress.admin.application.AdminService;
import com.example.imagecompress.auth.domain.User;
import com.example.imagecompress.image.domain.CompressedImage;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/users")
    public ResponseEntity<List<User>> listUsers() {
        return ResponseEntity.ok(adminService.listUsers());
    }

    @PutMapping("/users/{id}/role")
    public ResponseEntity<User> changeRole(@PathVariable UUID id,
                                           @RequestParam User.Role role) {
        return ResponseEntity.ok(adminService.changeRole(id, role));
    }

    @GetMapping("/images")
    public ResponseEntity<List<CompressedImage>> listAllImages() {
        return ResponseEntity.ok(adminService.listAllImages());
    }
}
