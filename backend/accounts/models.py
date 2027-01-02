from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models.functions import Lower, NullIf, Trim


class User(AbstractUser):
    class Meta(AbstractUser.Meta):
        constraints = [
            # Legacy accounts without an address can still sign in by username.
            models.UniqueConstraint(
                Lower(NullIf(Trim("email"), models.Value(""))),
                name="accounts_unique_email_ci",
            )
        ]
