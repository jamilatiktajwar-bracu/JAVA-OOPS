package io.storyspace.security;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AccountActionTokenRepository extends JpaRepository<AccountActionToken, UUID> {
    Optional<AccountActionToken> findByTokenHash(String tokenHash);

    List<AccountActionToken> findByAccount_IdAndPurposeAndUsedAtIsNull(UUID accountId, String purpose);
}
