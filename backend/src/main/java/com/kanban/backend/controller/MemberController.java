package com.kanban.backend.controller;

import com.kanban.backend.model.Dtos.*;
import com.kanban.backend.service.AccessService;
import com.kanban.backend.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://192.168.*.*:*"}, allowCredentials = "true")
public class MemberController {

    private final AccessService accessService;
    private final AuthService authService;

    public MemberController(AccessService accessService, AuthService authService) {
        this.accessService = accessService;
        this.authService = authService;
    }

    private static ResponseEntity<Map<String, String>> error(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }

    private static boolean isAssignableRole(String role) {
        return "EDITOR".equals(role) || "VIEWER".equals(role);
    }
    @GetMapping("/boards/{boardId}/members")
    public List<MemberDto> getMembers(@PathVariable Long boardId) {
        return accessService.getMembers(boardId);
    }

    @PutMapping("/boards/{boardId}/members/{userId}")
    public ResponseEntity<?> updateMemberRole(@PathVariable Long boardId, @PathVariable Long userId,
                                              @RequestBody RoleRequest request) {
        if (!isAssignableRole(request.role())) {
            return error(HttpStatus.BAD_REQUEST, "Допустимые роли: EDITOR, VIEWER");
        }
        if ("OWNER".equals(accessService.getRole(boardId, userId))) {
            return error(HttpStatus.BAD_REQUEST, "Роль владельца изменить нельзя");
        }
        return accessService.updateMemberRole(boardId, userId, request.role())
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    @DeleteMapping("/boards/{boardId}/members/{userId}")
    public ResponseEntity<?> removeMember(@PathVariable Long boardId, @PathVariable Long userId) {
        if ("OWNER".equals(accessService.getRole(boardId, userId))) {
            return error(HttpStatus.BAD_REQUEST, "Владелец не может покинуть доску. Удалите доску, если она не нужна");
        }
        return accessService.removeMember(boardId, userId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }
    @PostMapping("/boards/{boardId}/invitations")
    public ResponseEntity<?> createInvitation(@PathVariable Long boardId, @RequestBody InviteRequest request,
                                              @RequestAttribute("currentUserId") Long currentUserId) {
        if (request.email() == null || !request.email().contains("@")) {
            return error(HttpStatus.BAD_REQUEST, "Укажите корректную почту");
        }
        String role = request.role() == null ? "EDITOR" : request.role();
        if (!isAssignableRole(role)) {
            return error(HttpStatus.BAD_REQUEST, "Допустимые роли: EDITOR, VIEWER");
        }
        if (accessService.isMemberByEmail(boardId, request.email())) {
            return error(HttpStatus.CONFLICT, "Этот пользователь уже участник доски");
        }
        InvitationDto invitation = accessService.createInvitation(boardId, currentUserId, request.email(), role);
        return ResponseEntity.status(HttpStatus.CREATED).body(invitation);
    }

    @PostMapping("/invitations/{token}/accept")
    public ResponseEntity<?> acceptInvitation(@PathVariable String token,
                                              @RequestAttribute("currentUserId") Long currentUserId) {
        Optional<InvitationDto> found = accessService.findInvitationByToken(token);
        if (found.isEmpty()) {
            return error(HttpStatus.NOT_FOUND, "Приглашение не найдено");
        }
        InvitationDto invitation = found.get();
        UserDto user = authService.findUserById(currentUserId).orElseThrow();

        if (!invitation.email().equalsIgnoreCase(user.email())) {
            return error(HttpStatus.FORBIDDEN, "Приглашение выписано на другую почту: " + invitation.email());
        }
        if ("ACCEPTED".equals(invitation.status()) && accessService.getRole(invitation.boardId(), currentUserId) != null) {
            return ResponseEntity.ok(Map.of("boardId", invitation.boardId())); // повторное открытие ссылки
        }
        if (!"PENDING".equals(invitation.status())) {
            return error(HttpStatus.GONE, "Приглашение больше не действует");
        }
        if (Instant.parse(invitation.expiresAt()).isBefore(Instant.now())) {
            accessService.setInvitationStatus(invitation.id(), "EXPIRED");
            return error(HttpStatus.GONE, "Срок действия приглашения истёк");
        }

        accessService.addMember(invitation.boardId(), currentUserId, invitation.role());
        accessService.setInvitationStatus(invitation.id(), "ACCEPTED");
        accessService.addActivity(invitation.boardId(), currentUserId, "MEMBER_JOINED", "присоединился(ась) к доске");
        return ResponseEntity.ok(Map.of("boardId", invitation.boardId()));
    }
    @GetMapping("/boards/{boardId}/activities")
    public List<ActivityDto> getActivities(@PathVariable Long boardId) {
        return accessService.getActivities(boardId);
    }
    @PostMapping("/boards/{boardId}/activities")
    public ResponseEntity<Void> createActivity(@PathVariable Long boardId, @RequestBody ActivityRequest request,
                                               @RequestAttribute("currentUserId") Long currentUserId) {
        if (request.actionType() == null || request.description() == null) {
            return ResponseEntity.badRequest().build();
        }
        accessService.addActivity(boardId, currentUserId, request.actionType(), request.description());
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }
}