from django.test import TestCase

from gdrive_to_commons.token_crypto import (
    decrypt_access_token,
    encrypt_extra_data,
    encrypt_value,
    is_encrypted,
)


class TokenCryptoTest(TestCase):
    def test_round_trip(self):
        token = {"oauth_token": "abc", "oauth_token_secret": "xyz"}
        encrypted = encrypt_value(token)
        self.assertTrue(is_encrypted(encrypted))
        self.assertNotIn("abc", encrypted)
        self.assertEqual(decrypt_access_token(encrypted), token)

    def test_plaintext_token_is_passed_through(self):
        token = {"oauth_token": "abc", "oauth_token_secret": "xyz"}
        self.assertEqual(decrypt_access_token(token), token)

    def test_encrypt_extra_data_is_idempotent(self):
        data = {"access_token": {"oauth_token": "a"}, "auth_time": 123}
        once = encrypt_extra_data(data)
        twice = encrypt_extra_data(once)
        self.assertEqual(once, twice)
        self.assertTrue(is_encrypted(once["access_token"]))
        self.assertEqual(once["auth_time"], 123)

    def test_encrypt_extra_data_without_token(self):
        data = {"auth_time": 123}
        self.assertEqual(encrypt_extra_data(data), data)

    def test_tampered_value_raises(self):
        with self.assertRaises(ValueError):
            decrypt_access_token("enc:v1:not-a-valid-fernet-token")
