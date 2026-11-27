package com.kanban.backend.service;

import com.kanban.backend.model.Board;
import com.kanban.backend.repository.BoardRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class BoardService {

    private final BoardRepository boardRepository;

    public BoardService(BoardRepository boardRepository) {
        this.boardRepository = boardRepository;
    }

    public List<Board> getAllBoards() {
        return boardRepository.findAll();
    }

    public Optional<Board> getBoardById(Long id) {
        return boardRepository.findById(id);
    }

    public Board createBoard(Board board) {
        return boardRepository.save(board);
    }

    public boolean updateBoard(Board board) {
        return boardRepository.update(board);
    }

    public boolean deleteBoard(Long id) {
        return boardRepository.deleteById(id);
    }
}