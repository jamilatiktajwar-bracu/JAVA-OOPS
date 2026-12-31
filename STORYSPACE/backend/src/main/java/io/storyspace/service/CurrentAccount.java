package io.storyspace.service;

import io.storyspace.accounts.Account;
import io.storyspace.accounts.AccountRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Resolves the authenticated account or fails with 401. */
@Component
public class CurrentAccount {

    private final AccountRepository repo;

    public CurrentAccount(AccountRepository repo) {
        this.repo = repo;
    }

    public Account require() {
        Account account = optional();
        if (account == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required.");
        }
        return account;
    }

    /**
     * The signed-in account when a valid token was presented, else null.
     * For permit-all endpoints that personalize when they can (e.g. the
     * public channel page's subscribed flag) without requiring sign-in;
     * an invalid/expired token simply reads as anonymous, matching the
     * token filter, which never rejects a request outright.
     */
    public Account optional() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getName())) {
            return null;
        }
        return repo.findByEmailIgnoreCase(authentication.getName()).orElse(null);
    }
}
