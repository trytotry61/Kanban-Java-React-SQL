package com.kanban.backend.repository;

import com.kanban.backend.model.Board;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public class BoardRepository {

    private final JdbcTemplate jdbcTemplate;

    public BoardRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<Board> rowMapper = (rs, rowNum) ->
            new Board(
                    rs.getLong("id"),
                    rs.getString("name"),
                    rs.getString("description")
            );

    public List<Board> findAll() {
        String sql = "SELECT * FROM boards ORDER BY id";
        return jdbcTemplate.query(sql, rowMapper);
    }

    public Optional<Board> findById(Long id) {
        String sql = "SELECT * FROM boards WHERE id = ?";

        List<Board> boards = jdbcTemplate.query(sql, rowMapper, id);

        return boards.stream().findFirst();
    }

    public Board save(Board board) {
        String sql = "INSERT INTO boards (name, description) VALUES (?, ?)";

        jdbcTemplate.update(
                sql,
                board.getName(),
                board.getDescription()
        );

        Long id = jdbcTemplate.queryForObject(
                "SELECT last_insert_rowid()",
                Long.class
        );

        board.setId(id);

        return board;
    }

    public boolean update(Board board) {
        String sql = "UPDATE boards SET name = ?, description = ? WHERE id = ?";

        int updated = jdbcTemplate.update(
                sql,
                board.getName(),
                board.getDescription(),
                board.getId()
        );

        return updated > 0;
    }

    public boolean deleteById(Long id) {
        String sql = "DELETE FROM boards WHERE id = ?";

        int deleted = jdbcTemplate.update(sql, id);

        return deleted > 0;
    }
}