package io.storyspace.config;

import io.storyspace.mail.MailProvider;
import io.storyspace.mail.MailUnavailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Locale;

/**
 * Mail provider selection, fail-closed by default (same pattern as
 * storage/payments):
 * <ul>
 *   <li>{@code app.mail.provider=none} (default) — no email is sent;
 *       verification/reset requests answer 503 honestly.</li>
 *   <li>Anything else fails startup loudly until a real provider is
 *       implemented with Jamil's email account, instead of silently
 *       dropping verification and reset mail.</li>
 * </ul>
 */
@Configuration
public class MailConfig {

    @Bean
    MailProvider mailProvider(@Value("${app.mail.provider:none}") String provider) {
        return switch (provider.trim().toLowerCase(Locale.ROOT)) {
            case "none", "disabled" -> new DisabledMailProvider();
            default -> throw new IllegalStateException(
                    "Unsupported app.mail.provider '" + provider + "'. "
                            + "No email provider is connected yet; use 'none' until one is configured.");
        };
    }

    static final class DisabledMailProvider implements MailProvider {
        @Override public boolean isAvailable() { return false; }
        @Override public void sendEmailVerification(String to, String name, String link) {
            throw new MailUnavailableException();
        }
        @Override public void sendPasswordReset(String to, String name, String link) {
            throw new MailUnavailableException();
        }
    }
}
