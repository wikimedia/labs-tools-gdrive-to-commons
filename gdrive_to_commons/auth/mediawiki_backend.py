"""MediaWiki OAuth backend that encrypts tokens before they hit the database.

``social_core``'s ``MediaWiki`` backend (via ``OAuthAuth.extra_data``) stores
``response["access_token"]`` verbatim in ``UserSocialAuth.extra_data``.  We
override ``extra_data`` so the token is encrypted at rest.
"""

from social_core.backends.mediawiki import MediaWiki

from gdrive_to_commons.token_crypto import encrypt_extra_data


class EncryptedMediaWiki(MediaWiki):
    def extra_data(
        self,
        user,
        uid: str,
        response: dict,
        details: dict,
        pipeline_kwargs: dict,
    ) -> dict:
        data = super().extra_data(user, uid, response, details, pipeline_kwargs)
        return encrypt_extra_data(data)
