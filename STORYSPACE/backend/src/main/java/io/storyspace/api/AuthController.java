package io.storyspace.api;

import io.storyspace.api.ApiDtos.ActionTokenRequest;
import io.storyspace.api.ApiDtos.AuthResponse;
import io.storyspace.api.ApiDtos.ChangePasswordRequest;
import io.storyspace.api.ApiDtos.LoginRequest;
import io.storyspace.api.ApiDtos.PasswordResetConfirmRequest;
import io.storyspace.api.ApiDtos.PasswordResetRequest;
import io.storyspace.api.ApiDtos.RefreshRequest;
import io.storyspace.api.ApiDtos.RegisterRequest;
import io.storyspace.security.RateLimitExceededException;
import io.storyspace.mail.MailUnavailableException;
import io.storyspace.service.AccountActionService;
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
    private final AccountActionService accountActions;
    private final CurrentAccount current;

    public AuthController(AccountService service, AccountActionService accountActions,
                          CurrentAccount current) {
        this.service = service;
        this.accountActions = accountActions;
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

    /** Re-sends the verification email to the signed-in account. */
    @PostMapping("/verify-email/request")
    public Map<String, String> requestVerification(HttpServletRequest request) {
        accountActions.requestVerification(current.require(), clientIp(request));
        return Map.of("status", "verification-requested");
    }

    /** Consumes the single-use token from the verification email link. */
    @PostMapping("/verify-email/confirm")
    public Map<String, String> confirmVerification(@Valid @RequestBody ActionTokenRequest r) {
        accountActions.confirmVerification(r.token());
        return Map.of("status", "email-verified");
    }

    /**
     * Enumeration-safe: the same 202 whether or not the email has an
     * account. 503 only when no mail provider is connected at all.
     */
    @PostMapping("/password-reset/request")
    public ResponseEntity<Map<String, String>> requestPasswordReset(
            @Valid @RequestBody PasswordResetRequest r, HttpServletRequest request) {
        accountActions.requestPasswordReset(r.email(), clientIp(request));
        return ResponseEntity.accepted().body(Map.of("status",
                "If an account exists for this email, a password reset link is on its way."));
    }

    /** Consumes the reset token, sets the password, revokes all sessions. */
    @PostMapping("/password-reset/confirm")
    public Map<String, String> confirmPasswordReset(@Valid @RequestBody PasswordResetConfirmRequest r) {
        accountActions.confirmPasswordReset(r.token(), r.newPassword());
        return Map.of("status", "password-reset");
    }

    @ExceptionHandler(MailUnavailableException.class)
    public ResponseEntity<Map<String, String>> mailUnavailable(MailUnavailableException ex) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of("error", ex.getMessage()));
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
