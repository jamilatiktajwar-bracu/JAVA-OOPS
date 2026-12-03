package io.storyspace.api;

import io.storyspace.payments.PaymentWebhookService;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/payments")
public class PaymentWebhookController {
    private final PaymentWebhookService service;
    public PaymentWebhookController(PaymentWebhookService service){this.service=service;}

    @PostMapping(value="/webhook",consumes=MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> webhook(@RequestBody byte[] rawBody,
            @RequestHeader(value="X-Payment-Signature",required=false) String signature) {
        try {
            service.accept(rawBody,signature);
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).build();
        } catch(IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Payment webhook rejected.");
        } catch(IllegalStateException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Payment event conflicts with transaction state.");
        }
    }
}