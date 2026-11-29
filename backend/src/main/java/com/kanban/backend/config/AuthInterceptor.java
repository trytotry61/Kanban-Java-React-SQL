package com.kanban.backend.config;

import com.kanban.backend.service.AccessService;
import com.kanban.backend.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class AuthInterceptor implements HandlerInterceptor {

    private static final Pattern BOARD = Pattern.compile("^/api/boards/(\\d+)(/.*)?$");
    private static final Pattern COLUMNS_OF_BOARD = Pattern.compile("^/api/columns/board/(\\d+)$");
    private static final Pattern COLUMN = Pattern.compile("^/api/columns/(\\d+)$");
    private static final Pattern TASKS_OF_COLUMN = Pattern.compile("^/api/tasks/column/(\\d+)$");
    private static final Pattern TASK = Pattern.compile("^/api/tasks/(\\d+)(/(comments|attachments))?$");
    private static final Pattern COMMENT = Pattern.compile("^/api/comments/(\\d+)$");
    private static final Pattern ATTACHMENT = Pattern.compile("^/api/attachments/(\\d+)(/download)?$");
    private static final Pattern MEMBER = Pattern.compile("^/api/boards/\\d+/members/(\\d+)$");
    private static final Pattern OWNER_ONLY = Pattern.compile("^/api/boards/\\d+/(members(/\\d+)?|invitations)$");
    private static final Pattern BOARD_ITSELF = Pattern.compile("^/api/boards/\\d+$");

    private final AuthService authService;
    private final AccessService accessService;

    public AuthInterceptor(AuthService authService, AccessService accessService) {
        this.authService = authService;
        this.accessService = accessService;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws IOException {
        String method = request.getMethod();
        String path = request.getRequestURI();

        if ("OPTIONS".equalsIgnoreCase(method) || path.equals("/api/auth/login")
                || path.equals("/api/auth/register") || path.equals("/api/test")) {
            return true;
        }

        String header = request.getHeader("Authorization");
        Long userId = header != null && header.startsWith("Bearer ")
                ? authService.findUserIdByToken(header.substring(7)) : null;
        if (userId == null) {
            return reject(response, 401, "Требуется вход в систему");
        }
        request.setAttribute("currentUserId", userId);

        Long boardId = resolveBoardId(path);
        if (boardId == null) {
            return true;
        }

        String role = accessService.getRole(boardId, userId);
        if (role == null) {
            return reject(response, 403, "У вас нет доступа к этой доске");
        }
        if (AccessService.rank(role) < AccessService.rank(requiredRole(method, path, userId))) {
            return reject(response, 403, "Недостаточно прав для этого действия");
        }
        return true;
    }

    private Long resolveBoardId(String path) {
        Matcher m;
        if ((m = BOARD.matcher(path)).matches()) return Long.valueOf(m.group(1));
        if ((m = COLUMNS_OF_BOARD.matcher(path)).matches()) return Long.valueOf(m.group(1));
        if ((m = COLUMN.matcher(path)).matches()) return accessService.boardIdOfColumn(Long.valueOf(m.group(1)));
        if ((m = TASKS_OF_COLUMN.matcher(path)).matches()) return accessService.boardIdOfColumn(Long.valueOf(m.group(1)));
        if ((m = TASK.matcher(path)).matches()) return accessService.boardIdOfTask(Long.valueOf(m.group(1)));
        if ((m = COMMENT.matcher(path)).matches()) return accessService.boardIdOfComment(Long.valueOf(m.group(1)));
        if ((m = ATTACHMENT.matcher(path)).matches()) return accessService.boardIdOfAttachment(Long.valueOf(m.group(1)));
        return null;
    }

    private String requiredRole(String method, String path, Long userId) {
        if ("GET".equals(method)) return "VIEWER";

        Matcher member = MEMBER.matcher(path);
        if (member.matches() && "DELETE".equals(method) && Long.valueOf(member.group(1)).equals(userId)) {
            return "VIEWER";
        }
        if (OWNER_ONLY.matcher(path).matches()) return "OWNER";
        if ("DELETE".equals(method) && BOARD_ITSELF.matcher(path).matches()) return "OWNER";
        return "EDITOR";
    }

    private boolean reject(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"message\":\"" + message + "\"}");
        return false;
    }
}