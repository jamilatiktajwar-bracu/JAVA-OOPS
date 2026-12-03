package io.storyspace.payments;

import io.storyspace.accounts.Account;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name="payment_transactions",uniqueConstraints={
    @UniqueConstraint(name="uq_payment_provider_transaction",columnNames={"provider_key","provider_transaction_id"}),
    @UniqueConstraint(name="uk_payment_merchant_reference",columnNames={"merchant_reference"})
})
public class PaymentTransaction {
    @Id @GeneratedValue private UUID id;
    @Column(name="provider_key",nullable=false,length=40) private String providerKey;
    @Column(name="provider_transaction_id",nullable=false,length=200) private String providerTransactionId;
    @Column(name="merchant_reference",nullable=false,length=100,unique=true) private String merchantReference;
    @ManyToOne(optional=false,fetch=FetchType.LAZY) @JoinColumn(name="account_id",nullable=false) private Account account;
    @Column(name="plan_key",nullable=false,length=30) private String planKey;
    @Column(name="amount_minor",nullable=false) private long amountMinor;
    @Column(nullable=false,length=3) private String currency;
    @Column(name="payment_status",nullable=false,length=20) private String status="PENDING";
    @Column(name="paid_at") private Instant paidAt;
    @Column(name="expires_at",nullable=false) private Instant expiresAt;
    @Column(name="created_at",nullable=false) private Instant createdAt=Instant.now();
    @Column(name="updated_at",nullable=false) private Instant updatedAt=Instant.now();

    protected PaymentTransaction() {}
    public PaymentTransaction(String provider,String transaction,String reference,Account account,String plan,long amount,String currency) {
        providerKey=provider;providerTransactionId=transaction;merchantReference=reference;
        this.account=account;planKey=plan;amountMinor=amount;this.currency=currency;
        createdAt=Instant.now();updatedAt=createdAt;expiresAt=createdAt.plusSeconds(1800);
    }
    public boolean expireIfDue(Instant at) {
        if(!"PENDING".equals(status)||expiresAt==null||expiresAt.isAfter(at)) return false;
        status="EXPIRED";updatedAt=at;return true;
    }
    public boolean markPaid(Instant at) {
        if("PAID".equals(status)) return false;
        if(!"PENDING".equals(status)&&!"EXPIRED".equals(status))
            throw new IllegalStateException("Payment is not payable.");
        status="PAID";paidAt=at;updatedAt=at;return true;
    }
    public boolean markFailed(Instant at) {
        if("FAILED".equals(status)) return false;
        if(!"PENDING".equals(status)) throw new IllegalStateException("Only pending payments can fail.");
        status="FAILED";updatedAt=at;return true;
    }
    public boolean markRefunded(Instant at) {
        if("REFUNDED".equals(status)) return false;
        if(!"PAID".equals(status)) throw new IllegalStateException("Only paid payments can be refunded.");
        status="REFUNDED";updatedAt=at;return true;
    }
    public UUID getId(){return id;} public Account getAccount(){return account;}
    public String getPlanKey(){return planKey;} public String getStatus(){return status;}
    public String getMerchantReference(){return merchantReference;} public long getAmountMinor(){return amountMinor;}
    public String getCurrency(){return currency;} public String getProviderKey(){return providerKey;}
    public String getProviderTransactionId(){return providerTransactionId;}
    public Instant getPaidAt(){return paidAt;} public Instant getCreatedAt(){return createdAt;}
    public Instant getExpiresAt(){return expiresAt;}
}