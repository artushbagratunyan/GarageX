# Security requirements

- Never commit secrets or real personal data.
- Private garage and plates by default; enforce server-side ownership.
- Secure cookies, CSRF protection and HTTPS.
- Validate uploads and strip unnecessary metadata.
- Rate limit sensitive endpoints; avoid logging plates or credentials.
- Verify technical specifications; never invent fluid recommendations.
- Use licensed images and support data deletion.

## Wave 2 controls

- Use HTTPS for deployment and set `DJANGO_DEBUG=false`. Session and CSRF cookies use HttpOnly and SameSite=Lax. Both are Secure when debug is disabled. Serve the browser and API on the same site.
- `CORS_ALLOWED_ORIGINS` is also the trusted CSRF origin list. Supply only explicit, controlled frontend origins. The browser sends credentials and a fresh masked CSRF token for every mutation.
- Django validates and hashes passwords. Profile responses use an explicit field list, and writes accept only the current user's names. Keep all private resources scoped to authenticated ownership in later waves.
- Local console email prints live recovery links. Keep terminal output private. Use SMTP and an explicitly configured HTTPS `FRONTEND_URL` in deployment. Use `PASSWORD_RESET_TIMEOUT` to set the lifetime in seconds. Never log links, request bodies, credentials or cookie values.
- Recovery queues work for every valid address and returns a uniform response. Only active accounts with usable passwords receive mail. The in-process pool is best effort. A durable mail queue and monitored retries are needed before multi-worker production use.
- DRF limits registration to 10/hour, login to 15/minute, password changes to 6/minute, recovery to 10/hour and resets to 10/minute per session owner or anonymous client IP. Recovery also limits each address to 3/hour. Forwarded IP headers are ignored in the local configuration.
- The development throttle cache is per process. Configure a shared cache and trusted proxy handling, and enforce network-level limits before scaling out.

The anonymous CSRF checks follow the [DRF session authentication guidance](https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication). The recovery flow uses [Django password reset tokens](https://docs.djangoproject.com/en/5.2/topics/auth/default/#django.contrib.auth.views.PasswordResetView) and the [OWASP recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) on consistent responses and timing.
