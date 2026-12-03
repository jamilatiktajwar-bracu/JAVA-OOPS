package io.storyspace.payments;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction,UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PaymentTransaction p where p.merchantReference = :reference")
    Optional<PaymentTransaction> findByMerchantReferenceForUpdate(@Param("reference") String reference);
    Optional<PaymentTransaction> findByMerchantReference(String reference);
    Optional<PaymentTransaction> findByProviderKeyAndProviderTransactionId(String provider,String transaction);
    java.util.List<PaymentTransaction> findAllByAccount_IdOrderByCreatedAtDesc(java.util.UUID accountId);
    java.util.List<PaymentTransaction> findTop200ByStatusInOrderByCreatedAtAsc(java.util.Collection<String> statuses);
    @Modifying
    @Query("update PaymentTransaction p set p.status='EXPIRED', p.updatedAt=:now where p.status='PENDING' and p.expiresAt<=:now")
    int expirePendingBefore(@Param("now") Instant now);
}