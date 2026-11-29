package com.kanban.backend.model;

public final class Dtos {

    private Dtos() {
    }

    public record UserDto(Long id, String username, String email, String avatarUrl) {}

    public record MemberDto(Long id, Long boardId, Long userId, String username, String email,
                            String avatarUrl, String role, String joinedAt) {}

    public record InvitationDto(Long id, Long boardId, String email, String role, String token,
                                String status, String expiresAt) {}

    public record ActivityDto(Long id, Long boardId, Long userId, String username,
                              String actionType, String description, String createdAt) {}

    public record RegisterRequest(String username, String email, String password) {}

    public record LoginRequest(String email, String password) {}

    public record AuthResponse(UserDto user, String token) {}

    public record InviteRequest(String email, String role) {}

    public record RoleRequest(String role) {}

    public record ActivityRequest(String actionType, String description) {}
}