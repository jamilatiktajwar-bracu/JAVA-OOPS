package io.storyspace.api;

import io.storyspace.service.CurrentAccount;
import io.storyspace.service.SubscriptionService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;

@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {
    private final CurrentAccount current;
    private final SubscriptionService service;

    public SubscriptionController(CurrentAccount current, SubscriptionService service) {
        this.current = current;
        this.service = service;
    }

    @GetMapping("/plans")
    public Object plans() {
        return service.plans();
    }

    @GetMapping("/me")
    public Object current() {
        return service.current(current.require());
    }

    @PostMapping("/activate")
    public Object activate(@RequestBody Map<String, String> body) {
        String plan = body == null ? "" : body.getOrDefault("plan", "");
        if ("PLUS".equalsIgnoreCase(plan.trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Paid subscriptions require a verified payment-provider callback. Direct activation is disabled.");
        }
        return service.activate(current.require(), plan);
    }

    @PostMapping("/cancel")
    public Object cancel() {
        return service.cancel(current.require());
    }
}