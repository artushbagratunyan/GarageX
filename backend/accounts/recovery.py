import logging
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlencode

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db import connections
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from .serializers import users_by_email

logger = logging.getLogger(__name__)
delivery = ThreadPoolExecutor(max_workers=2, thread_name_prefix="reset-mail")


def request_reset(email):
    # Enqueue the same work for every address. SMTP latency never affects the response.
    delivery.submit(_deliver_reset, email)


def _deliver_reset(email):
    try:
        user = users_by_email(email).filter(is_active=True).first()
        if not user or not user.has_usable_password():
            return
        fragment = urlencode({
            "uid": urlsafe_base64_encode(force_bytes(user.pk)),
            "token": default_token_generator.make_token(user),
        })
        link = f"{settings.FRONTEND_URL}/reset-password#{fragment}"
        send_mail(
            "Reset your GarageX password",
            "Follow this link to choose a new GarageX password. It can be used once.\n\n"
            f"{link}\n\nIf you did not request this, you can ignore this email.",
            settings.DEFAULT_FROM_EMAIL,
            [user.email.strip()],
        )
    except Exception:
        # SMTP errors may contain a recipient, server credentials or the reset URL.
        logger.error("GarageX password reset delivery failed.")
    finally:
        connections.close_all()
