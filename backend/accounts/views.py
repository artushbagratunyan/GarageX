from django.contrib.auth import login, logout, update_session_auth_hash
from django.contrib.auth.tokens import default_token_generator
from django.db import transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.utils.http import urlsafe_base64_decode
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import JSONParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .models import User
from .recovery import request_reset
from .serializers import (
    ChangePasswordSerializer,
    CsrfSerializer,
    ForgotPasswordSerializer,
    LoginSerializer,
    MessageSerializer,
    ProfileEditSerializer,
    ProfileSerializer,
    RegistrationSerializer,
    ResetPasswordSerializer,
    check_password_pair,
)
from .throttles import RecoveryAddressThrottle


def csrf_failure(request, reason=""):
    return JsonResponse(
        {"errors": {"non_field_errors": ["Security check failed. Please try again."]}},
        status=403,
    )


# DRF's session check alone skips CSRF for anonymous requests, including login.
@method_decorator([never_cache, csrf_protect], name="dispatch")
class AuthView(APIView):
    parser_classes = [JSONParser]
    throttle_classes = [ScopedRateThrottle]

    def get_authenticate_header(self, request):
        return "Session"

    def handle_exception(self, exc):
        response = super().handle_exception(exc)
        errors = response.data
        if not isinstance(errors, dict):
            errors = {"non_field_errors": errors}
        elif "detail" in errors:
            errors = {"non_field_errors": [errors["detail"]]}
        response.data = {"errors": errors}
        return response


class CsrfView(AuthView):
    permission_classes = [AllowAny]

    @extend_schema(responses=CsrfSerializer)
    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class RegisterView(AuthView):
    permission_classes = [AllowAny]
    throttle_scope = "register"

    @extend_schema(request=RegistrationSerializer, responses={201: ProfileSerializer})
    def post(self, request):
        serializer = RegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        login(request, user)
        return Response(ProfileSerializer(user).data, status=status.HTTP_201_CREATED)


class LoginView(AuthView):
    permission_classes = [AllowAny]
    throttle_scope = "login"

    @extend_schema(request=LoginSerializer, responses=ProfileSerializer)
    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        login(request, user)
        return Response(ProfileSerializer(user).data)


class LogoutView(AuthView):
    @extend_schema(request=None, responses={204: None})
    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class MeView(AuthView):
    @extend_schema(responses=ProfileSerializer)
    def get(self, request):
        return Response(ProfileSerializer(request.user).data)

    @extend_schema(request=ProfileEditSerializer, responses=ProfileSerializer)
    def patch(self, request):
        serializer = ProfileEditSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        return Response(ProfileSerializer(serializer.save()).data)


class ChangePasswordView(AuthView):
    throttle_scope = "change_password"

    @extend_schema(request=ChangePasswordSerializer, responses=MessageSerializer)
    @transaction.atomic
    def post(self, request):
        user = User.objects.select_for_update().get(pk=request.user.pk)
        serializer = ChangePasswordSerializer(user, data=request.data)
        serializer.is_valid(raise_exception=True)
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password"])
        update_session_auth_hash(request, user)
        return Response({"detail": "Password updated."})


class ForgotPasswordView(AuthView):
    permission_classes = [AllowAny]
    throttle_scope = "forgot_password"
    throttle_classes = [ScopedRateThrottle, RecoveryAddressThrottle]

    @extend_schema(request=ForgotPasswordSerializer, responses=MessageSerializer)
    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request_reset(serializer.validated_data["email"])
        return Response({"detail": "If this email matches an account, a reset link will be sent."})


class ResetPasswordView(AuthView):
    permission_classes = [AllowAny]
    throttle_scope = "reset_password"

    @extend_schema(request=ResetPasswordSerializer, responses=MessageSerializer)
    @transaction.atomic
    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            pk = int(urlsafe_base64_decode(data["uid"]))
        except (TypeError, ValueError, OverflowError):
            pk = 0
        # Serialize concurrent submissions so only one can use a valid link.
        user = None
        if 0 < pk < 2**63:
            user = User.objects.select_for_update().filter(pk=pk, is_active=True).first()
        if not user or not user.has_usable_password() or not default_token_generator.check_token(
            user, data["token"]
        ):
            raise ValidationError({"token": ["This reset link is invalid or has expired."]})
        check_password_pair(data, user)
        user.set_password(data["new_password"])
        user.save(update_fields=["password"])
        return Response({"detail": "Password reset. Log in with your new password."})
