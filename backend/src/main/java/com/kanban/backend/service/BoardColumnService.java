package com.kanban.backend.service;

import com.kanban.backend.model.BoardColumn;
import com.kanban.backend.repository.BoardColumnRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class BoardColumnService {

    private final BoardColumnRepository columnRepository;

    public BoardColumnService(BoardColumnRepository columnRepository) {
        this.columnRepository = columnRepository;
    }

    public List<BoardColumn> getColumnsByBoardId(Long boardId) {
        return columnRepository.findByBoardId(boardId);
    }

    public Optional<BoardColumn> getColumnById(Long id) {
        return columnRepository.findById(id);
    }

    public BoardColumn createColumn(BoardColumn column) {
        return columnRepository.save(column);
    }

    public boolean updateColumn(BoardColumn column) {
        return columnRepository.update(column);
    }

    public boolean deleteColumn(Long id) {
        return columnRepository.deleteById(id);
    }
}