from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """Keep the project's user model swappable from the first migration."""
