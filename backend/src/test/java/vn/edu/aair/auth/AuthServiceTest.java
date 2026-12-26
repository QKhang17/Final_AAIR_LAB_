package vn.edu.aair.auth;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import vn.edu.aair.accounts.User;
import vn.edu.aair.exception.AuthException;
import vn.edu.aair.accounts.UserRepository;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private JwtService jwtService;

    @Mock
    private AccountSecurity accountSecurity;

    private BCryptPasswordEncoder passwordEncoder;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder(4);
        authService = new AuthService(userRepository, passwordEncoder, jwtService, accountSecurity);
    }

    @Test
    void loginReturnsTokenAndRoleRouteForValidCredentials() {
        User user = activeUser("terminology01", "Term@123", "TERMINOLOGY");
        when(userRepository.findByUsernameIgnoreCase("terminology01")).thenReturn(Optional.of(user));
        when(accountSecurity.state(1L)).thenReturn(new AccountSecurity.State(3, false));
        when(jwtService.generateToken(user, 3)).thenReturn("signed-token");
        when(jwtService.getExpirationMs()).thenReturn(28_800_000L);

        LoginResponse response = authService.login(new LoginRequest("terminology01", "Term@123"));

        assertEquals("signed-token", response.accessToken());
        assertEquals("TERMINOLOGY", response.user().role());
        assertEquals("/main/HTML/User/Terminology/Dashboard.html", response.user().redirectPath());
        assertEquals(28_800L, response.expiresIn());
    }

    @Test
    void loginReturnsAdminDashboardForAdminAccount() {
        User user = activeUser("admin01", "Admin@123", "ADMIN");
        when(userRepository.findByUsernameIgnoreCase("admin01")).thenReturn(Optional.of(user));
        when(accountSecurity.state(1L)).thenReturn(new AccountSecurity.State(3, false));
        when(jwtService.generateToken(user, 3)).thenReturn("signed-token");
        when(jwtService.getExpirationMs()).thenReturn(28_800_000L);

        LoginResponse response = authService.login(new LoginRequest("admin01", "Admin@123"));

        assertEquals("ADMIN", response.user().role());
        assertEquals("/main/HTML/Admin/Dashboard.html", response.user().redirectPath());
    }

    @Test
    void loginTellsTheClientThatATemporaryPasswordMustBeChanged() {
        User user = activeUser("reviewer01", "Review@123", "REVIEWER");
        when(userRepository.findByUsernameIgnoreCase("reviewer01")).thenReturn(Optional.of(user));
        when(accountSecurity.state(1L)).thenReturn(new AccountSecurity.State(1, true));

        assertTrue(authService.login(new LoginRequest("reviewer01", "Review@123")).user().mustChangePassword());
    }

    @Test
    void loginRejectsWrongPassword() {
        User user = activeUser("terminology01", "Term@123", "TERMINOLOGY");
        when(userRepository.findByUsernameIgnoreCase("terminology01")).thenReturn(Optional.of(user));

        AuthException exception = assertThrows(
                AuthException.class,
                () -> authService.login(new LoginRequest("terminology01", "wrong-password"))
        );

        assertEquals("INVALID_CREDENTIALS", exception.getCode());
    }

    @Test
    void loginRejectsInactiveAccount() {
        User user = activeUser("reviewer01", "Review@123", "REVIEWER");
        user.setIsActive(false);
        when(userRepository.findByUsernameIgnoreCase("reviewer01")).thenReturn(Optional.of(user));

        AuthException exception = assertThrows(
                AuthException.class,
                () -> authService.login(new LoginRequest("reviewer01", "Review@123"))
        );

        assertEquals("ACCOUNT_INACTIVE", exception.getCode());
        assertTrue(exception.getMessage().contains("This account is locked or inactive"));
    }

    private User activeUser(String username, String rawPassword, String role) {
        User user = new User();
        user.setId(1L);
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setIsActive(true);
        user.setCreatedAt(LocalDateTime.now());
        user.setCreatedBy("SYSTEM");
        return user;
    }
}
