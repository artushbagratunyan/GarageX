from django.utils.crypto import salted_hmac
from rest_framework.throttling import SimpleRateThrottle


class RecoveryAddressThrottle(SimpleRateThrottle):
    rate = "3/hour"

    def get_cache_key(self, request, view):
        if not isinstance(request.data, dict):
            return None
        email = request.data.get("email")
        if not isinstance(email, str):
            return None
        return salted_hmac("garagex.reset", email.strip().casefold()).hexdigest()
