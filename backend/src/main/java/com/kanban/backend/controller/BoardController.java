package com.kanban.backend.controller;

import com.kanban.backend.model.Board;
import com.kanban.backend.service.AccessService;
import com.kanban.backend.service.BoardService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/boards")
@CrossOrigin(originPatterns = {"http://localhost:*", "http://192.168.*.*:*"}, allowCredentials = "true")
public class BoardController {

    private final BoardService boardService;
    private final AccessService accessService;

    public BoardController(BoardService boardService, AccessService accessService) {
        this.boardService = boardService;
        this.accessService = accessService;
    }

    @GetMapping
    public List<Board> getAllBoards(@RequestAttribute("currentUserId") Long currentUserId) {
        Set<Long> boardIds = new HashSet<>(accessService.getBoardIdsOfUser(currentUserId));
        return boardService.getAllBoards().stream()
                .filter(board -> boardIds.contains(board.getId()))
                .toList();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Board> getBoardById(@PathVariable Long id) {
        return boardService.getBoardById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Board> createBoard(
            @RequestBody Board board,
            @RequestAttribute("currentUserId") Long currentUserId
    ) {
        Board createdBoard = boardService.createBoard(board);
        accessService.addMember(createdBoard.getId(), currentUserId, "OWNER");
        return ResponseEntity.status(HttpStatus.CREATED).body(createdBoard);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Void> updateBoard(
            @PathVariable Long id,
            @RequestBody Board board
    ) {
        board.setId(id);

        if (boardService.updateBoard(board)) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBoard(@PathVariable Long id) {
        if (boardService.deleteBoard(id)) {
            accessService.deleteBoardData(id);
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}