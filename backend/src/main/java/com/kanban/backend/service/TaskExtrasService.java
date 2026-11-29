package com.kanban.backend.service;

import com.kanban.backend.model.Dtos.AttachmentDto;
import com.kanban.backend.model.Dtos.CommentDto;
import com.kanban.backend.model.Dtos.TaskCountsDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class TaskExtrasService {

    public record StoredFile(AttachmentDto info, Path path) {}

    private static final String COMMENT_SELECT =
            "SELECT m.id, m.task_id, m.author_id, u.username AS author_name, m.content, m.created_at, m.updated_at "
                    + "FROM comments m LEFT JOIN users u ON u.id = m.author_id";

    private static final String ATTACHMENT_SELECT =
            "SELECT a.id, a.task_id, a.uploaded_by_id, u.username AS uploader_name, a.file_name, a.content_type, "
                    + "a.size, a.created_at FROM attachments a LEFT JOIN users u ON u.id = a.uploaded_by_id";

    private static final RowMapper<CommentDto> COMMENT_MAPPER = (rs, i) -> new CommentDto(
            rs.getLong("id"), rs.getLong("task_id"), rs.getLong("author_id"), rs.getString("author_name"),
            rs.getString("content"), rs.getString("created_at"), rs.getString("updated_at"));

    private static final RowMapper<AttachmentDto> ATTACHMENT_MAPPER = (rs, i) -> new AttachmentDto(
            rs.getLong("id"), rs.getLong("task_id"), rs.getLong("uploaded_by_id"), rs.getString("uploader_name"),
            rs.getString("file_name"), rs.getString("content_type"), rs.getLong("size"), rs.getString("created_at"));

    private final JdbcTemplate jdbc;
    private final Path uploadDir;

    public TaskExtrasService(JdbcTemplate jdbc, @Value("${kanban.upload-dir:uploads}") String uploadDir) throws IOException {
        this.jdbc = jdbc;
        this.uploadDir = Path.of(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(this.uploadDir);
    }
    public List<CommentDto> getComments(Long taskId) {
        return jdbc.query(COMMENT_SELECT + " WHERE m.task_id = ? ORDER BY m.id", COMMENT_MAPPER, taskId);
    }

    public Optional<CommentDto> findComment(Long commentId) {
        return jdbc.query(COMMENT_SELECT + " WHERE m.id = ?", COMMENT_MAPPER, commentId).stream().findFirst();
    }

    public CommentDto addComment(Long taskId, Long authorId, String content) {
        String now = Instant.now().toString();
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(
                    "INSERT INTO comments (task_id, author_id, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, taskId);
            ps.setLong(2, authorId);
            ps.setString(3, content);
            ps.setString(4, now);
            ps.setString(5, now);
            return ps;
        }, keyHolder);
        return findComment(keyHolder.getKey().longValue()).orElseThrow();
    }

    public boolean updateComment(Long commentId, String content) {
        return jdbc.update("UPDATE comments SET content = ?, updated_at = ? WHERE id = ?",
                content, Instant.now().toString(), commentId) > 0;
    }

    public boolean deleteComment(Long commentId) {
        return jdbc.update("DELETE FROM comments WHERE id = ?", commentId) > 0;
    }
    public List<AttachmentDto> getAttachments(Long taskId) {
        return jdbc.query(ATTACHMENT_SELECT + " WHERE a.task_id = ? ORDER BY a.id", ATTACHMENT_MAPPER, taskId);
    }

    public Optional<AttachmentDto> findAttachment(Long attachmentId) {
        return jdbc.query(ATTACHMENT_SELECT + " WHERE a.id = ?", ATTACHMENT_MAPPER, attachmentId).stream().findFirst();
    }

    public AttachmentDto saveAttachment(Long taskId, Long userId, MultipartFile file) throws IOException {
        String fileName = cleanFileName(file.getOriginalFilename());
        String storedName = UUID.randomUUID().toString(); // имя на диске не зависит от имени пользователя
        Path target = uploadDir.resolve(storedName);

        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target);
        }

        try {
            KeyHolder keyHolder = new GeneratedKeyHolder();
            jdbc.update(connection -> {
                PreparedStatement ps = connection.prepareStatement(
                        "INSERT INTO attachments (task_id, uploaded_by_id, file_name, stored_name, content_type, size, created_at) "
                                + "VALUES (?, ?, ?, ?, ?, ?, ?)", Statement.RETURN_GENERATED_KEYS);
                ps.setLong(1, taskId);
                ps.setLong(2, userId);
                ps.setString(3, fileName);
                ps.setString(4, storedName);
                ps.setString(5, file.getContentType());
                ps.setLong(6, file.getSize());
                ps.setString(7, Instant.now().toString());
                return ps;
            }, keyHolder);
            return findAttachment(keyHolder.getKey().longValue()).orElseThrow();
        } catch (RuntimeException e) {
            Files.deleteIfExists(target);
            throw e;
        }
    }

    public Optional<StoredFile> findStoredFile(Long attachmentId) {
        Optional<AttachmentDto> info = findAttachment(attachmentId);
        if (info.isEmpty()) {
            return Optional.empty();
        }
        String storedName = jdbc.queryForObject("SELECT stored_name FROM attachments WHERE id = ?", String.class, attachmentId);
        return Optional.of(new StoredFile(info.get(), uploadDir.resolve(storedName)));
    }

    public boolean deleteAttachment(Long attachmentId) {
        Optional<StoredFile> stored = findStoredFile(attachmentId);
        if (stored.isEmpty()) {
            return false;
        }
        jdbc.update("DELETE FROM attachments WHERE id = ?", attachmentId);
        try {
            Files.deleteIfExists(stored.get().path());
        } catch (IOException ignored) {
        }
        return true;
    }

    private static String cleanFileName(String original) {
        String name = original == null ? "file" : original.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).replaceAll("\\p{Cntrl}", "").trim();
        if (name.isEmpty()) {
            name = "file";
        }
        return name.length() > 200 ? name.substring(name.length() - 200) : name;
    }
    public Map<Long, TaskCountsDto> getTaskCounts(Long boardId) {
        Map<Long, TaskCountsDto> counts = new LinkedHashMap<>();
        jdbc.query("SELECT t.id, "
                        + "(SELECT COUNT(*) FROM comments m WHERE m.task_id = t.id) AS comments_count, "
                        + "(SELECT COUNT(*) FROM attachments a WHERE a.task_id = t.id) AS attachments_count "
                        + "FROM tasks t JOIN columns col ON col.id = t.column_id WHERE col.board_id = ?",
                rs -> {
                    long taskId = rs.getLong("id");
                    counts.put(taskId, new TaskCountsDto(taskId, rs.getInt("comments_count"), rs.getInt("attachments_count")));
                }, boardId);
        return counts;
    }
}