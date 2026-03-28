# Test Credentials

The following users have been created:

| Username | Password |
|----------|----------|
| admin    | password123 |
| user1    | pass456 |

# Implementation Details

- Passwords are hashed using SHA-256
- Sessions expire after 5 minutes
- Sessions are extended on each request
- All routes are protected using middleware
- Security logs are stored in the security_log collection
- No forbidden JavaScript methods were used (map, filter, reduce, etc.)