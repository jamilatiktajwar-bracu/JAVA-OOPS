package io.storyspace.api;

import io.storyspace.payments.*;
import io.storyspace.service.CurrentAccount;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.net.URI;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/payments")
public class PaymentCheckoutController {
    private final CurrentAccount current;
    private final PaymentCheckoutProvider checkout;
    private final PaymentTransactionRepository transactions;
    public PaymentCheckoutController(CurrentAccount current,PaymentCheckoutProvider checkout,
            PaymentTransactionRepository transactions) {
        this.current=current;this.checkout=checkout;this.transactions=transactions;
    }
    public record CheckoutRequest(@NotBlank String planKey) {}
    @PostMapping("/checkout")
    public ResponseEntity<Map<String,Object>> create(@RequestBody CheckoutRequest input) {
        if(input==null||input.planKey()==null||!"PLUS".equalsIgnoreCase(input.planKey().trim()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported payment plan.");
        var account=current.require();
        String reference="SS-"+UUID.randomUUID().toString().replace("-","");
        var session=checkout.createCheckout(account,reference,"PLUS",29900,"BDT")
                .orElseThrow(()->new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Payment provider is not configured; no checkout was created."));
        URI uri;
        try {uri=URI.create(session.checkoutUrl());} catch(Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Invalid checkout URL.");
        }
        if(!"https".equalsIgnoreCase(uri.getScheme())||uri.getHost()==null||uri.getUserInfo()!=null
                ||!reference.equals(session.merchantReference())||session.providerKey()==null
                ||!session.providerKey().matches("[A-Za-z][A-Za-z0-9_-]{1,39}")
                ||session.providerTransactionId()==null||session.providerTransactionId().isBlank()||session.providerTransactionId().length()>200
                ||session.providerTransactionId().length()>200)
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Payment provider returned an invalid checkout session.");
        transactions.save(new PaymentTransaction(session.providerKey().toUpperCase(),session.providerTransactionId(),
                reference,account,"PLUS",29900,"BDT"));
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore())
                .body(Map.of("status","PENDING","merchantReference",reference,"checkoutUrl",session.checkoutUrl(),
                        "amountMinor",29900,"currency","BDT"));
    }
}