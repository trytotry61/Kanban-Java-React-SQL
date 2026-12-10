package com.kanban.backend.service;

import com.kanban.backend.model.Dtos.ActivityDto;
import com.kanban.backend.model.Dtos.InvitationDto;
import com.kanban.backend.model.Dtos.MemberDto;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class AccessService {

    private static final RowMapper<MemberDto> MEMBER_MAPPER = (rs, i) -> new MemberDto(
            rs.getLong("id"), rs.getLong("board_id"), rs.getLong("user_id"), rs.getString("username"),
            rs.getString("email"), rs.getString("avatar_url"), rs.getString("role"), rs.getString("joined_at"));

    private static final RowMapper<InvitationDto> INVITATION_MAPPER = (rs, i) -> new InvitationDto(
            rs.getLong("id"), rs.getLong("board_id"), rs.getString("email"), rs.getString("role"),
            rs.getString("token"), rs.getString("status"), rs.getString("expires_at"));

    private static final RowMapper<ActivityDto> ACTIVITY_MAPPER = (rs, i) -> new ActivityDto(
            rs.getLong("id"), rs.getLong("board_id"), rs.getLong("user_id"), rs.getString("username"),
            rs.getString("action_type"), rs.getString("description"), rs.getString("created_at"));

    private final JdbcTemplate jdbc;

    public AccessService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public static int rank(String role) {
        if (role == null) {
            return 0;
        }
        return switch (role) {
            case "OWNER" -> 3;
            case "EDITOR" -> 2;
            case "VIEWER" -> 1;
            default -> 0;
        };
    }


    public String getRole(Long boardId, Long userId) {
        return jdbc.queryForList("SELECT role FROM board_members WHERE board_id = ? AND user_id = ?",
                String.class, boardId, userId).stream().findFirst().orElse(null);
    }

    public boolean hasRoleAtLeast(Long boardId, Long userId, String minRole) {
        return rank(getRole(boardId, userId)) >= rank(minRole);
    }

    public Long boardIdOfColumn(Long columnId) {
        return jdbc.queryForList("SELECT board_id FROM columns WHERE id = ?", Long.class, columnId)
                .stream().findFirst().orElse(null);
    }
    public Long boardIdOfComment(Long commentId) {
        return jdbc.queryForList("SELECT col.board_id FROM comments m JOIN tasks t ON t.id = m.task_id "
                        + "JOIN columns col ON col.id = t.column_id WHERE m.id = ?", Long.class, commentId)
                .stream().findFirst().orElse(null);
    }

    public Long boardIdOfAttachment(Long attachmentId) {
        return jdbc.queryForList("SELECT col.board_id FROM attachments a JOIN tasks t ON t.id = a.task_id "
                        + "JOIN columns col ON col.id = t.column_id WHERE a.id = ?", Long.class, attachmentId)
                .stream().findFirst().orElse(null);
    }

    public Long boardIdOfTask(Long taskId) {
        return jdbc.queryForList(
                        "SELECT c.board_id FROM tasks t JOIN columns c ON c.id = t.column_id WHERE t.id = ?", Long.class, taskId)
                .stream().findFirst().orElse(null);
    }

    public List<Long> getBoardIdsOfUser(Long userId) {
        return jdbc.queryForList("SELECT board_id FROM board_members WHERE user_id = ?", Long.class, userId);
    }


    public List<MemberDto> getMembers(Long boardId) {
        return jdbc.query("SELECT m.id, m.board_id, m.user_id, u.username, u.email, u.avatar_url, m.role, m.joined_at "
                        + "FROM board_members m JOIN users u ON u.id = m.user_id WHERE m.board_id = ? ORDER BY m.id",
                MEMBER_MAPPER, boardId);
    }

    public void addMember(Long boardId, Long userId, String role) {
        jdbc.update("INSERT OR IGNORE INTO board_members (board_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)",
                boardId, userId, role, Instant.now().toString());
    }

    public boolean updateMemberRole(Long boardId, Long userId, String role) {
        return jdbc.update("UPDATE board_members SET role = ? WHERE board_id = ? AND user_id = ?", role, boardId, userId) > 0;
    }

    public boolean removeMember(Long boardId, Long userId) {
        return jdbc.update("DELETE FROM board_members WHERE board_id = ? AND user_id = ?", boardId, userId) > 0;
    }

    public boolean isMemberByEmail(Long boardId, String email) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM board_members m JOIN users u ON u.id = m.user_id "
                + "WHERE m.board_id = ? AND u.email = ?", Integer.class, boardId, email.trim().toLowerCase());
        return count != null && count > 0;
    }

    public InvitationDto createInvitation(Long boardId, Long invitedById, String email, String role) {
        String token = UUID.randomUUID().toString().replace("-", "") + UUID.randomUUID().toString().replace("-", "");
        jdbc.update("INSERT INTO invitations (board_id, invited_by_id, email, token, role, status, expires_at, created_at) "
                        + "VALUES (?, ?, ?, ?, ?, 'PENDING', ?, ?)",
                boardId, invitedById, email.trim().toLowerCase(), token, role,
                Instant.now().plus(7, ChronoUnit.DAYS).toString(), Instant.now().toString());
        return findInvitationByToken(token).orElseThrow();
    }

    public Optional<InvitationDto> findInvitationByToken(String token) {
        return jdbc.query("SELECT id, board_id, email, role, token, status, expires_at FROM invitations WHERE token = ?",
                INVITATION_MAPPER, token).stream().findFirst();
    }

    public void setInvitationStatus(Long invitationId, String status) {
        jdbc.update("UPDATE invitations SET status = ? WHERE id = ?", status, invitationId);
    }
    public void addActivity(Long boardId, Long userId, String actionType, String description) {
        jdbc.update("INSERT INTO activities (board_id, user_id, action_type, description, created_at) VALUES (?, ?, ?, ?, ?)",
                boardId, userId, actionType, description, Instant.now().toString());
    }

    public List<ActivityDto> getActivities(Long boardId) {
        return jdbc.query("SELECT a.id, a.board_id, a.user_id, u.username, a.action_type, a.description, a.created_at "
                + "FROM activities a LEFT JOIN users u ON u.id = a.user_id WHERE a.board_id = ? "
                + "ORDER BY a.id DESC LIMIT 30", ACTIVITY_MAPPER, boardId);
    }
    public void deleteBoardData(Long boardId) {
        jdbc.update("DELETE FROM activities WHERE board_id = ?", boardId);
        jdbc.update("DELETE FROM invitations WHERE board_id = ?", boardId);
        jdbc.update("DELETE FROM board_members WHERE board_id = ?", boardId);
    }
}