package io.storyspace.api;

import io.storyspace.api.ApiDtos.AuthResponse;
import io.storyspace.api.ApiDtos.ChangePasswordRequest;
import io.storyspace.api.ApiDtos.LoginRequest;
import io.storyspace.api.ApiDtos.RefreshRequest;
import io.storyspace.api.ApiDtos.RegisterRequest;
import io.storyspace.security.RateLimitExceededException;
import io.storyspace.service.AccountService;
import io.storyspace.service.CurrentAccount;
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
    private final CurrentAccount current;

    public AuthController(AccountService service, CurrentAccount current) {
        this.service = service;
        this.current = current;
    }

    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest r, HttpServletRequest request) {
        return service.register(r, clientIp(request));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest r, HttpServletRequest request) {
        return service.login(r, clientIp(request));
    }

    /** Rotates the refresh token and issues a fresh access token. */
    @PostMapping("/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshRequest r) {
        return service.refresh(r.refreshToken());
    }

    /** Single-device logout: revokes this refresh token's family. */
    @PostMapping("/logout")
    public Map<String, String> logout(@Valid @RequestBody RefreshRequest r) {
        service.logout(r.refreshToken());
        return Map.of("status", "logged-out");
    }

    /** Everywhere logout: all access + refresh tokens die immediately. */
    @PostMapping("/logout-all")
    public Map<String, String> logoutAll() {
        service.logoutAll(current.require());
        return Map.of("status", "logged-out-everywhere");
    }

    /** Changes password, revokes all other sessions, returns a fresh pair. */
    @PostMapping("/change-password")
    public AuthResponse changePassword(@Valid @RequestBody ChangePasswordRequest r) {
        return service.changePassword(current.require(), r.currentPassword(), r.newPassword());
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
