package io.storyspace.mail;

/** Email delivery is not configured; the action cannot be offered. */
public class MailUnavailableException extends RuntimeException {
    public MailUnavailableException() {
        super("Email delivery is not configured yet, so this cannot be sent. "
                + "Please contact support if you are locked out.");
    }
}
