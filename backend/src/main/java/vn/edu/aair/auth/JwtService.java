package vn.edu.aair.auth;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import vn.edu.aair.accounts.User;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class JwtService {
    private static final String SESSION_VERSION = "sv";

    private final SecretKey signingKey;
    private final long expirationMs;
    private final JwtRevocationService revocations;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms}") long expirationMs,
            JwtRevocationService revocations
    ) {
        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
        this.revocations = revocations;
    }

    public String generateToken(User user, int sessionVersion) {
        Instant now = Instant.now();

        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .subject(user.getUsername())
                .claim("role", user.getRole())
                .claim(SESSION_VERSION, sessionVersion)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusMillis(expirationMs)))
                .signWith(signingKey)
                .compact();
    }

    public String extractUsername(String token) {
        return extractClaims(token).getSubject();
    }

    public boolean isTokenValid(String token, User user, int sessionVersion) {
        Claims claims = extractClaims(token);
        // Tokens issued before session versions existed belong to version 0.
        Integer tokenVersion = claims.get(SESSION_VERSION, Integer.class);
        return user.getUsername().equalsIgnoreCase(claims.getSubject())
                && (tokenVersion == null ? 0 : tokenVersion) == sessionVersion
                && claims.getExpiration().after(new Date())
                && !revocations.isRevoked(fingerprint(token))
                && Boolean.TRUE.equals(user.getIsActive());
    }

    public void revoke(String token) {
        try {
            revocations.revoke(fingerprint(token), extractClaims(token).getExpiration().toInstant());
        } catch (io.jsonwebtoken.ExpiredJwtException ignored) {
            // A token that expires while logout runs is already invalid.
        }
    }

    private static String fingerprint(String token) {
        try {
            // Use the signed input so equivalent textual encodings of the signature share a revocation entry.
            String signedInput = token.substring(0, token.lastIndexOf('.'));
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(signedInput.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException("SHA-256 unavailable", error);
        }
    }

    public long getExpirationMs() {
        return expirationMs;
    }

    private Claims extractClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
