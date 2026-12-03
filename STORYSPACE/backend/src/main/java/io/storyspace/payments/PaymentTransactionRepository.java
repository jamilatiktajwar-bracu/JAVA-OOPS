package io.storyspace.payments;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction,UUID> {
    Optional<PaymentTransaction> findByMerchantReference(String reference);
    Optional<PaymentTransaction> findByProviderKeyAndProviderTransactionId(String provider,String transaction);
}