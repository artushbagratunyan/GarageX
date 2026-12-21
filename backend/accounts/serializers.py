from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from django.db.models import Value
from django.db.models.functions import Lower, NullIf, Trim
from rest_framework import serializers

from .models import User


def users_by_email(address):
    return User.objects.alias(
        address=Lower(NullIf(Trim("email"), Value("")))
    ).filter(address=Lower(Value(address)))


def password_field():
    return serializers.CharField(
        trim_whitespace=False, max_length=1024, write_only=True,
        style={"input_type": "password"},
    )


def check_password_pair(data, user, field="new_password"):
    if data[field] != data["confirm_password"]:
        raise serializers.ValidationError({"confirm_password": ["Passwords do not match."]})
    try:
        validate_password(data[field], user)
    except DjangoValidationError as error:
        raise serializers.ValidationError({field: error.messages}) from error


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("first_name", "last_name", "username", "email", "date_joined")
        read_only_fields = fields


class NamesSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)


class ProfileEditSerializer(NamesSerializer):
    def validate(self, attrs):
        if not attrs or set(self.initial_data) - self.fields.keys():
            raise serializers.ValidationError("Only first and last name can be updated.")
        return attrs

    def update(self, instance, validated_data):
        for name, value in validated_data.items():
            setattr(instance, name, value)
        # Do not overwrite a concurrent password change with stale model fields.
        instance.save(update_fields=list(validated_data))
        return instance


class RegistrationSerializer(NamesSerializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField(max_length=254)
    password = password_field()
    confirm_password = password_field()

    def validate_username(self, value):
        value = User.normalize_username(value)
        if "@" in value or len(value) > 150:
            raise serializers.ValidationError(
                "Use up to 150 letters, numbers or . + - _ without an @ sign."
            )
        UnicodeUsernameValidator()(value)
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("This username is taken.")
        return value

    def validate_email(self, value):
        if users_by_email(value).exists() or User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("This email is already in use.")
        return value

    def validate(self, attrs):
        user = User(**{key: attrs[key] for key in ("username", "email", "first_name", "last_name")})
        check_password_pair(attrs, user, "password")
        return attrs

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        try:
            with transaction.atomic():
                return User.objects.create_user(**validated_data)
        except IntegrityError as error:
            # A concurrent registration can win between validation and INSERT.
            if users_by_email(validated_data["email"]).exists():
                field, message = "email", "This email is already in use."
            elif User.objects.filter(username=validated_data["username"]).exists():
                field, message = "username", "This username is taken."
            else:
                raise
            raise serializers.ValidationError({field: [message]}) from error


class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField(max_length=254)
    password = password_field()

    def validate(self, attrs):
        identifier = attrs["identifier"]
        username = User.normalize_username(identifier)
        if "@" in identifier:
            # Also support pre-Wave 2 usernames containing @.
            username = users_by_email(identifier).values_list("username", flat=True).first() or identifier
        user = authenticate(
            self.context["request"], username=username, password=attrs["password"]
        )
        if user is None:
            raise serializers.ValidationError("Invalid username, email or password.")
        return {"user": user}


class ChangePasswordSerializer(serializers.Serializer):
    current_password = password_field()
    new_password = password_field()
    confirm_password = password_field()

    def validate(self, attrs):
        if not self.instance.check_password(attrs["current_password"]):
            raise serializers.ValidationError({"current_password": ["Incorrect current password."]})
        if attrs["current_password"] == attrs["new_password"]:
            raise serializers.ValidationError({"new_password": ["Choose a different password."]})
        check_password_pair(attrs, self.instance)
        return attrs


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=254)


class ResetPasswordSerializer(serializers.Serializer):
    uid = serializers.CharField(max_length=32, write_only=True)
    token = serializers.CharField(max_length=128, write_only=True)
    new_password = password_field()
    confirm_password = password_field()


class CsrfSerializer(serializers.Serializer):
    csrfToken = serializers.CharField()


class MessageSerializer(serializers.Serializer):
    detail = serializers.CharField()
