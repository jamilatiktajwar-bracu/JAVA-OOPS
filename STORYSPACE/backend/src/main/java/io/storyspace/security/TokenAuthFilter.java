package io.storyspace.security;

import io.storyspace.accounts.AccountRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Authenticates bearer access tokens. Beyond signature and expiry, the
 * token's version must match the account's current token version, so
 * logout-all / password change / refresh-reuse detection revoke access
 * immediately. Role is always loaded from the database, never trusted
 * from the token payload.
 */
@Component
public class TokenAuthFilter extends OncePerRequestFilter {

    private final TokenService tokens;
    private final AccountRepository accounts;

    public TokenAuthFilter(TokenService tokens, AccountRepository accounts) {
        this.tokens = tokens;
        this.accounts = accounts;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String header = req.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            TokenService.Claims claims = tokens.validate(header.substring(7));
            if (claims != null) {
                accounts.findById(claims.userId())
                        .filter(account -> account.getTokenVersion() == claims.tokenVersion())
                        .ifPresent(account -> {
                            var auth = new UsernamePasswordAuthenticationToken(
                                    account.getEmail(), null,
                                    List.of(new SimpleGrantedAuthority("ROLE_" + account.getRole())));
                            SecurityContextHolder.getContext().setAuthentication(auth);
                        });
            }
        }
        chain.doFilter(req, res);
    }
}
