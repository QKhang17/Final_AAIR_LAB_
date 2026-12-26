package vn.edu.aair.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.aair.accounts.UserResponse;
import vn.edu.aair.accounts.User;
import vn.edu.aair.exception.AuthException;
import vn.edu.aair.accounts.UserRepository;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AccountSecurity accountSecurity;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AccountSecurity accountSecurity
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.accountSecurity = accountSecurity;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String username = request.username().trim();
        User user = userRepository.findByUsernameIgnoreCase(username).orElse(null);

        if (user == null || !passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new AuthException(
                    "INVALID_CREDENTIALS",
                    HttpStatus.UNAUTHORIZED,
                    "Incorrect username or password"
            );
        }

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new AuthException(
                    "ACCOUNT_INACTIVE",
                    HttpStatus.FORBIDDEN,
                    "This account is locked or inactive"
            );
        }

        return issueSession(user);
    }

    /** Issues a token for the current session version, for example after the user changed the password. */
    @Transactional(readOnly = true)
    public LoginResponse renewSession(String username) {
        return issueSession(activeUser(username));
    }

    private LoginResponse issueSession(User user) {
        AccountSecurity.State state = accountSecurity.state(user.getId());
        return new LoginResponse(
                jwtService.generateToken(user, state.sessionVersion()),
                "Bearer",
                jwtService.getExpirationMs() / 1000,
                UserResponse.from(user, state.mustChangePassword())
        );
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String username) {
        User user = activeUser(username);
        return UserResponse.from(user, accountSecurity.state(user.getId()).mustChangePassword());
    }

    private User activeUser(String username) {
        User user = userRepository.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> new AuthException(
                        "USER_NOT_FOUND",
                        HttpStatus.UNAUTHORIZED,
                        "The account for this session was not found"
                ));

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new AuthException(
                    "ACCOUNT_INACTIVE",
                    HttpStatus.FORBIDDEN,
                    "This account is locked or inactive"
            );
        }

        return user;
    }
}
