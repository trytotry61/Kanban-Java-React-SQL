package com.kanban.backend.model;

public class Task {

    private Long id;
    private Long columnId;
    private String title;
    private String description;
    private String deadline;
    private Integer position;

    public Task() {
    }

    public Task(Long id, Long columnId, String title, String description, String deadline, Integer position) {
        this.id = id;
        this.columnId = columnId;
        this.title = title;
        this.description = description;
        this.deadline = deadline;
        this.position = position;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getColumnId() {
        return columnId;
    }

    public void setColumnId(Long columnId) {
        this.columnId = columnId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getDeadline() {
        return deadline;
    }

    public void setDeadline(String deadline) {
        this.deadline = deadline;
    }

    public Integer getPosition() {
        return position;
    }

    public void setPosition(Integer position) {
        this.position = position;
    }
}