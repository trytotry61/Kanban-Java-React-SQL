package com.kanban.backend.repository;

import com.kanban.backend.model.Task;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public class TaskRepository {

    private final JdbcTemplate jdbcTemplate;

    public TaskRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<Task> rowMapper = (rs, rowNum) ->
            new Task(
                    rs.getLong("id"),
                    rs.getLong("column_id"),
                    rs.getString("title"),
                    rs.getString("description"),
                    rs.getString("deadline"),
                    rs.getInt("position")
            );

    public List<Task> findByColumnId(Long columnId) {
        String sql = "SELECT * FROM tasks WHERE column_id = ? ORDER BY position";

        return jdbcTemplate.query(sql, rowMapper, columnId);
    }

    public Optional<Task> findById(Long id) {
        String sql = "SELECT * FROM tasks WHERE id = ?";

        List<Task> tasks = jdbcTemplate.query(sql, rowMapper, id);

        return tasks.stream().findFirst();
    }

    public Task save(Task task) {
        String sql = """
                INSERT INTO tasks (column_id, title, description, deadline, position)
                VALUES (?, ?, ?, ?, ?)
                """;

        jdbcTemplate.update(
                sql,
                task.getColumnId(),
                task.getTitle(),
                task.getDescription(),
                task.getDeadline(),
                task.getPosition()
        );

        Long id = jdbcTemplate.queryForObject(
                "SELECT last_insert_rowid()",
                Long.class
        );

        task.setId(id);

        return task;
    }

    public boolean update(Task task) {
        String sql = """
                UPDATE tasks
                SET column_id = ?, title = ?, description = ?, deadline = ?, position = ?
                WHERE id = ?
                """;

        int updated = jdbcTemplate.update(
                sql,
                task.getColumnId(),
                task.getTitle(),
                task.getDescription(),
                task.getDeadline(),
                task.getPosition(),
                task.getId()
        );

        return updated > 0;
    }

    public boolean deleteById(Long id) {
        String sql = "DELETE FROM tasks WHERE id = ?";

        int deleted = jdbcTemplate.update(sql, id);

        return deleted > 0;
    }
}