# Security requirements

- Never commit secrets or real personal data.
- Private garage and plates by default; enforce server-side ownership.
- Secure cookies, CSRF protection and HTTPS.
- Validate uploads and strip unnecessary metadata.
- Rate limit sensitive endpoints; avoid logging plates or credentials.
- Verify technical specifications; never invent fluid recommendations.
- Use licensed images and support data deletion.

## Deployment checks

Keep local HTTP defaults for development. Before release run `python manage.py check --deploy --fail-level WARNING` with deployment settings. Check the real API and frontend from outside the proxy, including redirects, cookies, response headers and certificate renewal.

- For a direct HTTPS origin that Django recognizes as secure, `DJANGO_SECURE_SSL_REDIRECT=true` redirects HTTP. If TLS ends at the edge, enforce HTTPS there and verify the edge policy separately. The app does not trust client-supplied scheme headers. Enabling a Django redirect when the app only sees HTTP can cause a loop.
- Leave `DJANGO_SECURE_HSTS_SECONDS=0` until the whole host serves HTTPS reliably. Test a short lifetime first. `DJANGO_SECURE_HSTS_INCLUDE_SUBDOMAINS` and `DJANGO_SECURE_HSTS_PRELOAD` default to false. Each needs explicit domain-owner review. Do not enable either just to clear a check. See [Django SecurityMiddleware](https://docs.djangoproject.com/en/5.2/ref/middleware/#http-strict-transport-security).
- Verify private garage responses use `Cache-Control: private, no-store` at the public edge. Never send review screenshots or personalized frames to a shared image cache.

## Wave 3 controls

- Garage, image and processing requests require a Django session. Writes require CSRF. Ownership comes from the session and private responses use no-store. Public catalog images contain no user data.
- Uploads are decoded, bounded, oriented, flattened and re-encoded without source metadata. Visible content such as plates, faces and reflections remains in the pixels. Users should choose photos they have permission to use.
- Keep database access and backups private. Deletion removes live rows. Backup retention is an operator responsibility. Avoid logging request bodies, masks, plate text, credentials or private image URLs. See [garage operations](GARAGE.md) for draft expiry and deployment limits.

## Wave 2 controls

- Use HTTPS for deployment and set `DJANGO_DEBUG=false`. Session and CSRF cookies use HttpOnly and SameSite=Lax. Both are Secure when debug is disabled. Serve the browser and API on the same site.
- `CORS_ALLOWED_ORIGINS` is also the trusted CSRF origin list. Supply only explicit, controlled frontend origins. The browser sends credentials and a fresh masked CSRF token for every mutation.
- Django validates and hashes passwords. Profile responses use an explicit field list, and writes accept only the current user's names. Keep all private resources scoped to authenticated ownership in later waves.
- Local console email prints live recovery links. Keep terminal output private. Use SMTP and an explicitly configured HTTPS `FRONTEND_URL` in deployment. Use `PASSWORD_RESET_TIMEOUT` to set the lifetime in seconds. Never log links, request bodies, credentials or cookie values.
- Recovery queues work for every valid address and returns a uniform response. Only active accounts with usable passwords receive mail. The in-process pool is best effort. A durable mail queue and monitored retries are needed before multi-worker production use.
- DRF limits registration to 10/hour, login to 15/minute, password changes to 6/minute, recovery to 10/hour and resets to 10/minute per session owner or anonymous client IP. Recovery also limits each address to 3/hour. Forwarded IP headers are ignored in the local configuration.
- The development throttle cache is per process. Configure a shared cache and trusted proxy handling, and enforce network-level limits before scaling out.

The anonymous CSRF checks follow the [DRF session authentication guidance](https://www.django-rest-framework.org/api-guide/authentication/#sessionauthentication). The recovery flow uses [Django password reset tokens](https://docs.djangoproject.com/en/5.2/topics/auth/default/#django.contrib.auth.views.PasswordResetView) and the [OWASP recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) on consistent responses and timing.
