package com.kanban.backend.controller;

import com.kanban.backend.model.BoardColumn;
import com.kanban.backend.service.BoardColumnService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.kanban.backend.service.AccessService;

import java.util.List;

@RestController
@RequestMapping("/api/columns")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://192.168.*.*:*"}, allowCredentials = "true")
public class BoardColumnController {

    private final BoardColumnService columnService;
    private final AccessService accessService;

    public BoardColumnController(BoardColumnService columnService, AccessService accessService) {
        this.columnService = columnService;
        this.accessService = accessService;
    }

    @GetMapping("/board/{boardId}")
    public List<BoardColumn> getColumnsByBoardId(@PathVariable Long boardId) {
        return columnService.getColumnsByBoardId(boardId);
    }

    @GetMapping("/{id}")
    public ResponseEntity<BoardColumn> getColumnById(@PathVariable Long id) {
        return columnService.getColumnById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<BoardColumn> createColumn(
            @RequestBody BoardColumn column,
            @RequestAttribute("currentUserId") Long currentUserId
    ) {
        if (column.getBoardId() == null || !accessService.hasRoleAtLeast(column.getBoardId(), currentUserId, "EDITOR")) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        BoardColumn createdColumn = columnService.createColumn(column);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdColumn);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Void> updateColumn(
            @PathVariable Long id,
            @RequestBody BoardColumn column
    ) {
        column.setId(id);

        if (columnService.updateColumn(column)) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteColumn(@PathVariable Long id) {
        if (columnService.deleteColumn(id)) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}