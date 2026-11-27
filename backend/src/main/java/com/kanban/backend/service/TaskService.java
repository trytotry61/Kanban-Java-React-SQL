package com.kanban.backend.service;

import com.kanban.backend.model.Task;
import com.kanban.backend.repository.TaskRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class TaskService {

    private final TaskRepository taskRepository;

    public TaskService(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }

    public List<Task> getTasksByColumnId(Long columnId) {
        return taskRepository.findByColumnId(columnId);
    }

    public Optional<Task> getTaskById(Long id) {
        return taskRepository.findById(id);
    }

    public Task createTask(Task task) {
        return taskRepository.save(task);
    }

    public boolean updateTask(Task task) {
        return taskRepository.update(task);
    }

    public boolean deleteTask(Long id) {
        return taskRepository.deleteById(id);
    }
}