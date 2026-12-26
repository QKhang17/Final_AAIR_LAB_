package vn.edu.aair.accounts;

import vn.edu.aair.workflow.WorkspaceService;

import jakarta.mail.MessagingException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class AccountMailService {
    private static final Logger LOG = LoggerFactory.getLogger(AccountMailService.class);
    private final JavaMailSender mailSender;
    private final String from;
    private final String loginUrl;

    public AccountMailService(JavaMailSender mailSender, @Value("${app.mail.from:}") String from,
                              @Value("${app.cors.allowed-origin:}") String frontendOrigins) {
        this.mailSender = mailSender;
        this.from = from;
        this.loginUrl = frontendOrigins.split(",")[0].trim() + "/main/HTML/Home/signIn.html";
    }

    public void sendCredentials(String recipient, String username, String password, String role) {
        send(recipient, "Your AAIR account has been created",
                buildEmail("Your AAIR account has been created", "Your AAIR account is ready",
                        "Hello, your AAIR account is ready. Use the details below to sign in for the first time.",
                        username, password, roleRow(role), "If you did not request this account, you can ignore this email."),
                "Could not send the email; the account was not created");
    }

    public void sendPasswordReset(String recipient, String username, String password) {
        send(recipient, "Your AAIR password has been reset",
                buildEmail("Your AAIR password has been reset", "Your password has been reset",
                        "An administrator or manager reset your password. Your old password no longer works and you have been signed out everywhere.",
                        username, password, "", "If you did not ask for this, contact your administrator."),
                "Could not send the email; the password was not changed");
    }

    private void send(String recipient, String subject, String body, String failureMessage) {
        if (from == null || from.isBlank()) {
            throw WorkspaceService.error(HttpStatus.SERVICE_UNAVAILABLE,
                    "MAIL_USERNAME/MAIL_FROM is not configured to send login details");
        }
        try {
            var message = mailSender.createMimeMessage();
            var helper = new MimeMessageHelper(message, "UTF-8");
            helper.setFrom(from);
            helper.setTo(recipient);
            helper.setSubject(subject);
            helper.setText(body, true);
            mailSender.send(message);
        } catch (MailException | MessagingException exception) {
            LOG.error("Failed to send account sign-in email to {}", recipient, exception);
            throw WorkspaceService.error(HttpStatus.SERVICE_UNAVAILABLE,
                    failureMessage);
        }
    }

    private String roleRow(String role) {
        return """
                                      <tr>
                                        <td style="padding:0; font-size:13px; line-height:20px; color:#6a7084; width:38%%;">Role</td>
                                        <td style="padding:0; font-size:15px; line-height:20px; font-weight:700; color:#242635;">%s</td>
                                      </tr>
                """.formatted(escapeHtml(role));
    }

    /** The heading, introduction, role row and closing note are fixed texts; account values are escaped. */
    private String buildEmail(String title, String heading, String introduction, String username, String password,
                              String roleRow, String closingNote) {
        String safeUsername = escapeHtml(username);
        String safePassword = escapeHtml(password);
        return """
                <!doctype html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                  <meta http-equiv="X-UA-Compatible" content="IE=edge">
                  <title>%s</title>
                </head>
                <body style="margin:0; padding:0; background-color:#f3f4f8; font-family:Arial, Helvetica, sans-serif; color:#242635;">
                  <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" border="0" style="width:100%%; background-color:#f3f4f8; margin:0; padding:24px 12px;">
                    <tr>
                      <td align="center" style="padding:0;">
                        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%%; max-width:600px; background-color:#ffffff; border-collapse:collapse; border-radius:14px; overflow:hidden;">
                          <tr>
                            <td style="background-color:#7b1fb3; padding:28px 32px; text-align:left;">
                              <div style="font-size:28px; line-height:34px; font-weight:700; letter-spacing:1px; color:#ffffff;">AAIR</div>
                              <div style="font-size:14px; line-height:20px; color:#efe3f8; margin-top:6px;">Your account details</div>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:32px;">
                              <h1 style="margin:0 0 14px; font-size:22px; line-height:30px; font-weight:700; color:#242635;">%s</h1>
                              <p style="margin:0 0 18px; font-size:15px; line-height:24px; color:#4b4f63;">%s</p>
                              <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" border="0" style="width:100%%; background-color:#f6f7fb; border:1px solid #e1e4ee; border-radius:10px; border-collapse:separate; margin:24px 0;">
                                <tr>
                                  <td style="padding:20px 22px;">
                                    <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" border="0" style="width:100%%; border-collapse:collapse;">
                                      <tr>
                                        <td style="padding:0 0 12px; font-size:13px; line-height:20px; color:#6a7084; width:38%%;">Username</td>
                                        <td style="padding:0 0 12px; font-size:15px; line-height:20px; font-weight:700; color:#242635;">%s</td>
                                      </tr>
                                      <tr>
                                        <td style="padding:0 0 12px; font-size:13px; line-height:20px; color:#6a7084; width:38%%;">Temporary password</td>
                                        <td style="padding:0 0 12px; font-family:'Courier New', Courier, monospace; font-size:15px; line-height:20px; font-weight:700; color:#242635; word-break:break-all;">%s</td>
                                      </tr>
%s
                                    </table>
                                  </td>
                                </tr>
                              </table>
                              <p style="margin:0 0 24px; font-size:15px; line-height:24px; color:#4b4f63;">You will be asked to choose your own password after signing in.</p>
                              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
                                <tr>
                                  <td bgcolor="#7b1fb3" style="border-radius:8px;">
                                    <a href="%s" target="_blank" style="display:inline-block; padding:13px 24px; font-size:15px; line-height:20px; font-weight:700; color:#ffffff; text-decoration:none; background-color:#7b1fb3; border-radius:8px;">Sign in now</a>
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>
                          <tr>
                            <td style="background-color:#fafbfe; border-top:1px solid #e8ebf2; padding:20px 32px;">
                              <p style="margin:0 0 8px; font-size:12px; line-height:18px; color:#7a8094;">This is an automated email from AAIR. Please do not reply.</p>
                              <p style="margin:0 0 8px; font-size:12px; line-height:18px; color:#7a8094;">Need help? Contact your administrator.</p>
                              <p style="margin:0; font-size:12px; line-height:18px; color:#7a8094;">%s</p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(title, heading, introduction, safeUsername, safePassword, roleRow, loginUrl, closingNote);
    }

    private String escapeHtml(String value) {
        if (value == null) return "";
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
