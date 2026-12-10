package com.kanban.backend.controller;

import com.kanban.backend.model.Task;
import com.kanban.backend.service.TaskService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.kanban.backend.service.AccessService;
import java.util.List;

@RestController
@RequestMapping("/api/tasks")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://192.168.*.*:*"}, allowCredentials = "true")
public class TaskController {

    private final TaskService taskService;
    private final AccessService accessService;

    public TaskController(TaskService taskService, AccessService accessService) {
        this.taskService = taskService;
        this.accessService = accessService;
    }

    @GetMapping("/column/{columnId}")
    public List<Task> getTasksByColumnId(@PathVariable Long columnId) {
        return taskService.getTasksByColumnId(columnId);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Task> getTaskById(@PathVariable Long id) {
        return taskService.getTaskById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Task> createTask(
            @RequestBody Task task,
            @RequestAttribute("currentUserId") Long currentUserId
    ) {
        Long boardId = task.getColumnId() == null ? null : accessService.boardIdOfColumn(task.getColumnId());

        if (boardId == null || !accessService.hasRoleAtLeast(boardId, currentUserId, "EDITOR")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        Task createdTask = taskService.createTask(task);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdTask);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Void> updateTask(
            @PathVariable Long id,
            @RequestBody Task task
    ) {
        task.setId(id);

        if (taskService.updateTask(task)) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(@PathVariable Long id) {
        if (taskService.deleteTask(id)) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}