package io.storyspace.api;

import io.storyspace.api.ApiDtos.AuthResponse;
import io.storyspace.api.ApiDtos.LoginRequest;
import io.storyspace.api.ApiDtos.RegisterRequest;
import io.storyspace.security.RateLimitExceededException;
import io.storyspace.service.AccountService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AccountService service;

    public AuthController(AccountService service) {
        this.service = service;
    }

    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest r, HttpServletRequest request) {
        return service.register(r, clientIp(request));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest r, HttpServletRequest request) {
        return service.login(r, clientIp(request));
    }

    /**
     * Credential failures are 401 and duplicate registration is 409, with the
     * same generic message for unknown email and wrong password. Previously
     * these surfaced as unhandled 500s.
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> authFailure(IllegalArgumentException ex) {
        HttpStatus status = ex.getMessage() != null && ex.getMessage().contains("already exists")
                ? HttpStatus.CONFLICT : HttpStatus.UNAUTHORIZED;
        return ResponseEntity.status(status).body(Map.of("error", ex.getMessage()));
    }

    @ExceptionHandler(RateLimitExceededException.class)
    public ResponseEntity<Map<String, String>> rateLimited(RateLimitExceededException ex) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, Long.toString(ex.retryAfterSeconds()))
                .body(Map.of("error", ex.getMessage()));
    }

    /**
     * The direct peer address. Forwarded headers are not trusted here: until
     * a trusted-proxy configuration exists, honouring X-Forwarded-For would
     * let clients spoof their way around the per-IP budget.
     */
    private String clientIp(HttpServletRequest request) {
        String addr = request.getRemoteAddr();
        return addr == null ? "" : addr;
    }
}
