package io.storyspace.mail;

/**
 * Outbound email for account actions. No provider is connected yet, so
 * the default implementation is fail-closed: it reports itself
 * unavailable and account-action requests answer 503 instead of
 * pretending an email was sent. A real provider (SMTP/SES/etc.) plugs
 * in here once Jamil has an account; the raw action token must only
 * ever travel inside the email link, never in an API response or log.
 */
public interface MailProvider {

    /** True only when a real provider can actually deliver mail. */
    boolean isAvailable();

    void sendEmailVerification(String toEmail, String displayName, String verificationLink);

    void sendPasswordReset(String toEmail, String displayName, String resetLink);
}
