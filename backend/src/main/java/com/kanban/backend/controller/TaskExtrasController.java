package com.kanban.backend.controller;

import com.kanban.backend.model.Dtos.*;
import com.kanban.backend.service.AccessService;
import com.kanban.backend.service.TaskExtrasService;
import com.kanban.backend.service.TaskExtrasService.StoredFile;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://192.168.*.*:*"}, allowCredentials = "true")
public class TaskExtrasController {

    private static final int MAX_COMMENT_LENGTH = 2000;

    private final TaskExtrasService extrasService;
    private final AccessService accessService;

    public TaskExtrasController(TaskExtrasService extrasService, AccessService accessService) {
        this.extrasService = extrasService;
        this.accessService = accessService;
    }

    private static ResponseEntity<Map<String, String>> error(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }

    private boolean taskExists(Long taskId) {
        return accessService.boardIdOfTask(taskId) != null;
    }

    private boolean isOwnerOfBoard(Long boardId, Long userId) {
        return boardId != null && "OWNER".equals(accessService.getRole(boardId, userId));
    }
    @GetMapping("/tasks/{taskId}/comments")
    public ResponseEntity<?> getComments(@PathVariable Long taskId) {
        if (!taskExists(taskId)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(extrasService.getComments(taskId));
    }

    @PostMapping("/tasks/{taskId}/comments")
    public ResponseEntity<?> createComment(@PathVariable Long taskId, @RequestBody CommentRequest request,
                                           @RequestAttribute("currentUserId") Long currentUserId) {
        if (!taskExists(taskId)) {
            return ResponseEntity.notFound().build();
        }
        String content = request.content() == null ? "" : request.content().trim();
        if (content.isEmpty() || content.length() > MAX_COMMENT_LENGTH) {
            return error(HttpStatus.BAD_REQUEST, "Комментарий должен быть от 1 до " + MAX_COMMENT_LENGTH + " символов");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(extrasService.addComment(taskId, currentUserId, content));
    }

    @PutMapping("/comments/{commentId}")
    public ResponseEntity<?> updateComment(@PathVariable Long commentId, @RequestBody CommentRequest request,
                                           @RequestAttribute("currentUserId") Long currentUserId) {
        Optional<CommentDto> comment = extrasService.findComment(commentId);
        if (comment.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        if (!comment.get().authorId().equals(currentUserId)) {
            return error(HttpStatus.FORBIDDEN, "Редактировать можно только свой комментарий");
        }
        String content = request.content() == null ? "" : request.content().trim();
        if (content.isEmpty() || content.length() > MAX_COMMENT_LENGTH) {
            return error(HttpStatus.BAD_REQUEST, "Комментарий должен быть от 1 до " + MAX_COMMENT_LENGTH + " символов");
        }
        extrasService.updateComment(commentId, content);
        return ResponseEntity.ok(extrasService.findComment(commentId).orElseThrow());
    }

    @DeleteMapping("/comments/{commentId}")
    public ResponseEntity<?> deleteComment(@PathVariable Long commentId,
                                           @RequestAttribute("currentUserId") Long currentUserId) {
        Optional<CommentDto> comment = extrasService.findComment(commentId);
        if (comment.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        boolean allowed = comment.get().authorId().equals(currentUserId)
                || isOwnerOfBoard(accessService.boardIdOfComment(commentId), currentUserId);
        if (!allowed) {
            return error(HttpStatus.FORBIDDEN, "Удалить комментарий может автор или владелец доски");
        }
        extrasService.deleteComment(commentId);
        return ResponseEntity.noContent().build();
    }
    @GetMapping("/tasks/{taskId}/attachments")
    public ResponseEntity<?> getAttachments(@PathVariable Long taskId) {
        if (!taskExists(taskId)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(extrasService.getAttachments(taskId));
    }

    @PostMapping(path = "/tasks/{taskId}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadAttachment(@PathVariable Long taskId, @RequestParam("file") MultipartFile file,
                                              @RequestAttribute("currentUserId") Long currentUserId) throws IOException {
        if (!taskExists(taskId)) {
            return ResponseEntity.notFound().build();
        }
        if (file.isEmpty()) {
            return error(HttpStatus.BAD_REQUEST, "Файл пустой");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(extrasService.saveAttachment(taskId, currentUserId, file));
    }

    @GetMapping("/attachments/{attachmentId}/download")
    public ResponseEntity<Resource> downloadAttachment(@PathVariable Long attachmentId) {
        Optional<StoredFile> stored = extrasService.findStoredFile(attachmentId);
        if (stored.isEmpty() || !Files.exists(stored.get().path())) {
            return ResponseEntity.notFound().build();
        }
        AttachmentDto info = stored.get().info();
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM) // всегда скачивание, не открытие в браузере
                .contentLength(info.size())
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(info.fileName(), StandardCharsets.UTF_8).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(new FileSystemResource(stored.get().path()));
    }

    @DeleteMapping("/attachments/{attachmentId}")
    public ResponseEntity<?> deleteAttachment(@PathVariable Long attachmentId,
                                              @RequestAttribute("currentUserId") Long currentUserId) {
        Optional<AttachmentDto> attachment = extrasService.findAttachment(attachmentId);
        if (attachment.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        boolean allowed = attachment.get().uploadedById().equals(currentUserId)
                || isOwnerOfBoard(accessService.boardIdOfAttachment(attachmentId), currentUserId);
        if (!allowed) {
            return error(HttpStatus.FORBIDDEN, "Удалить файл может загрузивший его или владелец доски");
        }
        extrasService.deleteAttachment(attachmentId);
        return ResponseEntity.noContent().build();
    }
    @GetMapping("/boards/{boardId}/task-counts")
    public Map<Long, TaskCountsDto> getTaskCounts(@PathVariable Long boardId) {
        return extrasService.getTaskCounts(boardId);
    }
}