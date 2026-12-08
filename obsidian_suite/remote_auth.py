"""Fail-closed remote MCP authentication, independent of the private tunnel."""
from hmac import compare_digest


def remote_token(options):
    """Reject invalid enabled configurations without including secrets in errors."""
    if not options.get("enable_remote_mcp", False):
        return None
    token = options.get("remote_mcp_api_key", "")
    if (not isinstance(token, str) or not 32 <= len(token) <= 8192
            or not token.isascii() or any(not 33 <= ord(c) <= 126 for c in token)):
        raise ValueError("Remote MCP requires a valid Bearer token of at least 32 characters")
    return token


class BearerOnly:
    """Authenticate every remote HTTP request, including requests from loopback."""

    def __init__(self, app, token):
        if not token:
            raise ValueError("Remote MCP requires authentication")
        self.app = app
        self.expected = token.encode("ascii")

    async def __call__(self, scope, receive, send):
        if scope["type"] == "lifespan":
            return await self.app(scope, receive, send)
        if scope["type"] != "http":
            if scope["type"] == "websocket":
                await send({"type": "websocket.close", "code": 1008})
            return
        headers = scope.get("headers", [])
        auth = [value for name, value in headers if name.lower() == b"authorization"]
        if any(name.lower() == b"origin" for name, _ in headers):
            status = 403
        elif len(auth) != 1:
            status = 401
        else:
            scheme, _, supplied = auth[0].partition(b" ")
            status = None if scheme.lower() == b"bearer" and compare_digest(supplied, self.expected) else 401
        if status is not None:
            response = [(b"cache-control", b"no-store")]
            if status == 401:
                response.append((b"www-authenticate", b'Bearer realm="Obsidian MCP"'))
            await send({"type": "http.response.start", "status": status, "headers": response})
            await send({"type": "http.response.body", "body": b""})
            return

        async def no_store(message):
            if message["type"] == "http.response.start":
                message = {**message, "headers": [
                    (k, v) for k, v in message.get("headers", []) if k.lower() != b"cache-control"
                ] + [(b"cache-control", b"no-store")]}
            await send(message)

        await self.app(scope, receive, no_store)
