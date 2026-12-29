"""Remove OAuth access tokens that have not been used for a long time.

Wikimedia OAuth 1.0 tokens do not carry an expiry date in the stored
``extra_data`` (only the last ``auth_time``).  Users who have not logged in
for ``--max-age-days`` are unlikely to come back, so their stored access token
is dropped from ``extra_data`` while keeping the account association.  The
next login re-populates a fresh (encrypted) token.

Run as a Toolforge scheduled job, e.g.::

    python manage.py purge_expired_tokens --max-age-days 180
"""

import time

from django.core.management.base import BaseCommand
from django.utils import timezone
from social_django.models import UserSocialAuth

from gdrive_to_commons.token_crypto import scrub_plaintext_token

DEFAULT_MAX_AGE_DAYS = 180


class Command(BaseCommand):
    help = "Delete stored OAuth access tokens older than --max-age-days."

    def add_arguments(self, parser):
        parser.add_argument(
            "--max-age-days",
            type=int,
            default=DEFAULT_MAX_AGE_DAYS,
            help="Drop tokens whose last auth_time is older than this many days.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Report what would be purged without modifying the database.",
        )

    def handle(self, *args, **options):
        max_age_days = options["max_age_days"]
        dry_run = options["dry_run"]
        cutoff = time.time() - max_age_days * 86400

        purged = 0
        skipped = 0
        qs = UserSocialAuth.objects.filter(provider="mediawiki").only(
            "id", "extra_data"
        )
        for social in qs.iterator():
            extra_data = social.extra_data or {}
            if "access_token" not in extra_data:
                continue

            auth_time = extra_data.get("auth_time")
            expired = auth_time is None or float(auth_time) < cutoff
            if not expired:
                skipped += 1
                continue

            purged += 1
            if not dry_run:
                # ``set_extra_data`` merges dicts, so it cannot remove keys;
                # assign the scrubbed dict and save it directly.
                social.extra_data = scrub_plaintext_token(extra_data)
                social.save(update_fields=["extra_data"])

        action = "Would purge" if dry_run else "Purged"
        self.stdout.write(
            self.style.SUCCESS(
                f"{action} {purged} expired token(s) "
                f"(max age {max_age_days}d), kept {skipped} recent token(s) "
                f"as of {timezone.now().isoformat()}."
            )
        )
