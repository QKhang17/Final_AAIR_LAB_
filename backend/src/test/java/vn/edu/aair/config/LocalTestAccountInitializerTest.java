package vn.edu.aair.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class LocalTestAccountInitializerTest {

    @Test
    void doesNothingWhenPasswordIsNotConfigured() {
        var db = mock(JdbcTemplate.class);
        var passwords = mock(PasswordEncoder.class);

        new LocalTestAccountInitializer(db, passwords, "").run(new DefaultApplicationArguments());

        verify(passwords, never()).encode(anyString());
        verify(db, never()).update(anyString(), anyString(), anyString(), anyString(), anyString());
        verify(db, never()).update(eq("UPDATE users SET password = ?"), anyString());
    }

    @Test
    void seedsMissingRoleAccountsAndUnifiesAllPasswordsUsingEnvironmentPassword() {
        var db = mock(JdbcTemplate.class);
        var passwords = mock(PasswordEncoder.class);
        when(passwords.encode("123456")).thenReturn("$2a$10$encoded");
        when(db.queryForObject(anyString(), eq(Long.class), anyString(), anyString())).thenReturn(0L);
        when(db.update(eq("UPDATE users SET password = ?"), eq("$2a$10$encoded"))).thenReturn(9);

        new LocalTestAccountInitializer(db, passwords, "123456").run(new DefaultApplicationArguments());

        verify(passwords).encode("123456");
        verify(db, times(9)).update(
                eq("INSERT INTO users(username, email, password, role, is_active, status, created_by) VALUES (?, ?, ?, ?, true, 'AVAILABLE', 'LOCAL_SEED')"),
                anyString(), anyString(), eq("$2a$10$encoded"), anyString());
        verify(db).update("UPDATE users SET password = ?", "$2a$10$encoded");
    }
}
