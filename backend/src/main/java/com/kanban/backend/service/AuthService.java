package com.kanban.backend.service;

import com.kanban.backend.model.Dtos.UserDto;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;

@Service
public class AuthService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int ITERATIONS = 120_000;

    private static final RowMapper<UserDto> USER_MAPPER = (rs, i) -> new UserDto(
            rs.getLong("id"), rs.getString("username"), rs.getString("email"), rs.getString("avatar_url"));

    private final JdbcTemplate jdbc;

    public AuthService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public UserDto register(String username, String email, String password) {
        String normalizedEmail = email.trim().toLowerCase();
        String normalizedName = username.trim();

        Integer exists = jdbc.queryForObject(
                "SELECT COUNT(*) FROM users WHERE email = ? OR username = ?", Integer.class, normalizedEmail, normalizedName);
        if (exists != null && exists > 0) {
            throw new IllegalStateException("Пользователь с такой почтой или именем уже существует");
        }

        Integer usersCount = jdbc.queryForObject("SELECT COUNT(*) FROM users", Integer.class);
        String now = Instant.now().toString();
        String passwordHash = hashPassword(password);

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(
                    "INSERT INTO users (username, email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, normalizedName);
            ps.setString(2, normalizedEmail);
            ps.setString(3, passwordHash);
            ps.setString(4, now);
            ps.setString(5, now);
            return ps;
        }, keyHolder);
        long userId = keyHolder.getKey().longValue();

        if (usersCount != null && usersCount == 0) {
            // первый пользователь забирает уже существующие доски без владельца
            jdbc.update("INSERT INTO board_members (board_id, user_id, role, joined_at) "
                    + "SELECT id, ?, 'OWNER', ? FROM boards WHERE id NOT IN (SELECT board_id FROM board_members)", userId, now);
        }
        return findUserById(userId).orElseThrow();
    }

    public Optional<UserDto> login(String email, String password) {
        List<String[]> rows = jdbc.query("SELECT id, password_hash FROM users WHERE email = ?",
                (rs, i) -> new String[]{String.valueOf(rs.getLong("id")), rs.getString("password_hash")},
                email.trim().toLowerCase());
        if (rows.isEmpty() || !verifyPassword(password, rows.get(0)[1])) {
            return Optional.empty();
        }
        return findUserById(Long.parseLong(rows.get(0)[0]));
    }

    public Optional<UserDto> findUserById(Long id) {
        return jdbc.query("SELECT id, username, email, avatar_url FROM users WHERE id = ?", USER_MAPPER, id)
                .stream().findFirst();
    }

    public String createToken(Long userId) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = HexFormat.of().formatHex(bytes);
        jdbc.update("INSERT INTO auth_tokens (token, user_id, created_at) VALUES (?, ?, ?)",
                token, userId, Instant.now().toString());
        return token;
    }

    public Long findUserIdByToken(String token) {
        return jdbc.queryForList("SELECT user_id FROM auth_tokens WHERE token = ?", Long.class, token)
                .stream().findFirst().orElse(null);
    }

    public void deleteToken(String token) {
        jdbc.update("DELETE FROM auth_tokens WHERE token = ?", token);
    }

    private static String hashPassword(String password) {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        return Base64.getEncoder().encodeToString(salt) + ":" + Base64.getEncoder().encodeToString(pbkdf2(password, salt));
    }

    private static boolean verifyPassword(String password, String stored) {
        String[] parts = stored.split(":");
        byte[] salt = Base64.getDecoder().decode(parts[0]);
        byte[] expected = Base64.getDecoder().decode(parts[1]);
        return MessageDigest.isEqual(expected, pbkdf2(password, salt));
    }

    private static byte[] pbkdf2(String password, byte[] salt) {
        try {
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, ITERATIONS, 256);
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}