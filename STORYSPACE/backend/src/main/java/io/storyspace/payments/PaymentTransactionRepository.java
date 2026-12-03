package io.storyspace.payments;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.UUID;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction,UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PaymentTransaction p where p.merchantReference = :reference")
    Optional<PaymentTransaction> findByMerchantReferenceForUpdate(@Param("reference") String reference);
    Optional<PaymentTransaction> findByMerchantReference(String reference);
    Optional<PaymentTransaction> findByProviderKeyAndProviderTransactionId(String provider,String transaction);
    java.util.List<PaymentTransaction> findAllByAccount_IdOrderByCreatedAtDesc(java.util.UUID accountId);
}