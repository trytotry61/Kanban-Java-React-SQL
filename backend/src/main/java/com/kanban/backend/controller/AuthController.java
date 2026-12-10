package com.kanban.backend.controller;

import com.kanban.backend.model.Dtos.*;
import com.kanban.backend.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://192.168.*.*:*"}, allowCredentials = "true")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    private static ResponseEntity<Map<String, String>> error(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        if (request.username() == null || request.username().isBlank()
                || request.email() == null || !request.email().contains("@")
                || request.password() == null || request.password().length() < 6) {
            return error(HttpStatus.BAD_REQUEST, "Укажите имя, почту и пароль не короче 6 символов");
        }
        try {
            UserDto user = authService.register(request.username(), request.email(), request.password());
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(new AuthResponse(user, authService.createToken(user.id())));
        } catch (IllegalStateException e) {
            return error(HttpStatus.CONFLICT, e.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        if (request.email() == null || request.password() == null) {
            return error(HttpStatus.BAD_REQUEST, "Укажите почту и пароль");
        }
        Optional<UserDto> user = authService.login(request.email(), request.password());
        if (user.isEmpty()) {
            return error(HttpStatus.UNAUTHORIZED, "Неверная почта или пароль");
        }
        return ResponseEntity.ok(new AuthResponse(user.get(), authService.createToken(user.get().id())));
    }

    @GetMapping("/me")
    public ResponseEntity<UserDto> me(@RequestAttribute("currentUserId") Long currentUserId) {
        return authService.findUserById(currentUserId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.status(HttpStatus.UNAUTHORIZED).build());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@RequestHeader(value = "Authorization", required = false) String header) {
        if (header != null && header.startsWith("Bearer ")) {
            authService.deleteToken(header.substring(7));
        }
        return ResponseEntity.noContent().build();
    }
}