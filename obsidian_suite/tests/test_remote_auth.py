"""Exercise the authentication boundary without opening a network listener."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from remote_auth import BearerOnly, remote_token

TOKEN = "fictional-ci-token-12345678901234567890"


class RemoteTokenTests(unittest.TestCase):
    def test_disabled_and_enabled(self):
        self.assertIsNone(remote_token({}))
        self.assertIsNone(remote_token({"enable_remote_mcp": False, "remote_mcp_api_key": TOKEN}))
        self.assertEqual(remote_token({"enable_remote_mcp": True, "remote_mcp_api_key": TOKEN}), TOKEN)

    def test_invalid_enabled_configuration(self):
        for token in ("", "short", TOKEN + " ", TOKEN + "\n", TOKEN + "é", None):
            with self.subTest(token=repr(token)), self.assertRaises(ValueError):
                remote_token({"enable_remote_mcp": True, "remote_mcp_api_key": token})


class BearerTests(unittest.IsolatedAsyncioTestCase):
    async def request(self, headers, client=("127.0.0.1", 1)):
        messages = []
        called = []

        async def app(scope, receive, send):
            called.append(True)
            await send({"type": "http.response.start", "status": 200, "headers": []})
            await send({"type": "http.response.body", "body": b"ok"})

        async def send(message):
            messages.append(message)

        await BearerOnly(app, TOKEN)({"type": "http", "headers": headers, "client": client}, None, send)
        return messages[0]["status"], bool(called), messages[0]["headers"]

    async def test_no_bypass_and_wrong_tokens(self):
        for headers in ([], [(b"authorization", b"Bearer wrong")],
                        [(b"x-forwarded-for", b"127.0.0.1")],
                        [(b"authorization", b"Basic " + TOKEN.encode())]):
            for client in (("127.0.0.1", 1), ("::1", 1), ("192.0.2.1", 1)):
                code, called, _ = await self.request(headers, client)
                self.assertEqual((code, called), (401, False))

    async def test_valid_token_and_origin_rejection(self):
        auth = (b"authorization", b"Bearer " + TOKEN.encode())
        self.assertEqual((await self.request([auth]))[:2], (200, True))
        self.assertIn((b"cache-control", b"no-store"), (await self.request([auth]))[2])
        self.assertEqual((await self.request([auth, auth]))[:2], (401, False))
        self.assertEqual((await self.request([auth, (b"origin", b"https://example.invalid")]))[:2],
                         (403, False))
