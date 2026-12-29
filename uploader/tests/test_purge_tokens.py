import time

from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import TestCase
from social_django.models import UserSocialAuth

from gdrive_to_commons.token_crypto import encrypt_value


class PurgeExpiredTokensCommandTest(TestCase):
    def _make(self, username, auth_time):
        user = User.objects.create(username=username)
        social = UserSocialAuth.objects.create(
            provider="mediawiki", user=user, uid=username
        )
        social.set_extra_data(
            {
                "access_token": encrypt_value({"oauth_token": "t"}),
                "auth_time": auth_time,
            }
        )
        return social

    def test_purges_only_expired_tokens(self):
        old = self._make("olduser", time.time() - 400 * 86400)
        recent = self._make("newuser", time.time() - 10 * 86400)

        call_command("purge_expired_tokens", "--max-age-days", "180")

        old.refresh_from_db()
        recent.refresh_from_db()
        self.assertNotIn("access_token", old.extra_data)
        self.assertIn("access_token", recent.extra_data)

    def test_dry_run_does_not_modify(self):
        old = self._make("olduser", time.time() - 400 * 86400)

        call_command("purge_expired_tokens", "--max-age-days", "180", "--dry-run")

        old.refresh_from_db()
        self.assertIn("access_token", old.extra_data)
