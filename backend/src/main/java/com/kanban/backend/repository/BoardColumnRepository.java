package com.kanban.backend.repository;

import com.kanban.backend.model.BoardColumn;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public class BoardColumnRepository {

    private final JdbcTemplate jdbcTemplate;

    public BoardColumnRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<BoardColumn> rowMapper = (rs, rowNum) ->
            new BoardColumn(
                    rs.getLong("id"),
                    rs.getLong("board_id"),
                    rs.getString("name"),
                    rs.getInt("position")
            );

    public List<BoardColumn> findByBoardId(Long boardId) {
        String sql = "SELECT * FROM columns WHERE board_id = ? ORDER BY position";

        return jdbcTemplate.query(sql, rowMapper, boardId);
    }

    public Optional<BoardColumn> findById(Long id) {
        String sql = "SELECT * FROM columns WHERE id = ?";

        List<BoardColumn> columns = jdbcTemplate.query(sql, rowMapper, id);

        return columns.stream().findFirst();
    }

    public BoardColumn save(BoardColumn column) {
        String sql = "INSERT INTO columns (board_id, name, position) VALUES (?, ?, ?)";

        jdbcTemplate.update(
                sql,
                column.getBoardId(),
                column.getName(),
                column.getPosition()
        );

        Long id = jdbcTemplate.queryForObject(
                "SELECT last_insert_rowid()",
                Long.class
        );

        column.setId(id);

        return column;
    }

    public boolean update(BoardColumn column) {
        String sql = "UPDATE columns SET name = ?, position = ? WHERE id = ?";

        int updated = jdbcTemplate.update(
                sql,
                column.getName(),
                column.getPosition(),
                column.getId()
        );

        return updated > 0;
    }

    public boolean deleteById(Long id) {
        String sql = "DELETE FROM columns WHERE id = ?";

        int deleted = jdbcTemplate.update(sql, id);

        return deleted > 0;
    }
}