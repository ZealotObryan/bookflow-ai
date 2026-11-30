from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi import HTTPException, Response

from app.modules.identity import router as identity
from app.modules.identity.schemas import (
    LoginRequest,
    MobileRefreshRequest,
    MobileTokenResponse,
    TokenResponse,
)


class FakeDatabase:
    def __init__(self, session=None, user=None):
        self.session = session
        self.user = user
        self.commits = 0
        self.executed = 0

    def scalar(self, _statement):
        return self.session

    def get(self, _model, _identity):
        return self.user

    def execute(self, _statement):
        self.executed += 1

    def commit(self):
        self.commits += 1


def test_mobile_token_response_contains_native_refresh_token():
    response = MobileTokenResponse(
        access_token="access",
        expires_in=600,
        refresh_token="refresh",
    )
    assert response.token_type == "bearer"
    assert response.refresh_token == "refresh"


def test_mobile_login_returns_refresh_token_in_response_body(monkeypatch):
    user = SimpleNamespace(
        id=uuid4(),
        email_normalized="owner@example.com",
        password_hash="hashed",
        is_active=True,
        email_verified_at=datetime.now(UTC),
    )
    db = FakeDatabase(session=user, user=user)
    monkeypatch.setattr(identity, "verify_password", lambda *_: True)
    monkeypatch.setattr(
        identity,
        "_issue_session",
        lambda *_: (TokenResponse(access_token="access", expires_in=600), "native-refresh"),
    )

    response = Response()
    result = identity.mobile_login(
        LoginRequest(email="owner@example.com", password="password123"),
        response,
        db,
    )

    assert response.headers["cache-control"] == "no-store"
    assert "set-cookie" not in response.headers
    assert result.access_token == "access"
    assert result.refresh_token == "native-refresh"
    assert db.commits == 1


def test_mobile_refresh_rotates_token_and_revokes_previous_session(monkeypatch):
    now = datetime.now(UTC)
    user = SimpleNamespace(id=uuid4(), is_active=True, email_verified_at=now)
    session = SimpleNamespace(
        id=uuid4(),
        user_id=user.id,
        revoked_at=None,
        expires_at=now + timedelta(days=5),
        last_used_at=now,
        created_at=now,
    )
    db = FakeDatabase(session=session, user=user)
    monkeypatch.setattr(identity, "hash_refresh_token", lambda _token: "hashed-old")
    monkeypatch.setattr(
        identity,
        "get_settings",
        lambda: SimpleNamespace(session_idle_timeout_minutes=720),
    )
    monkeypatch.setattr(
        identity,
        "_issue_session",
        lambda *_: (TokenResponse(access_token="new-access", expires_in=600), "new-refresh"),
    )

    response = Response()
    result = identity.mobile_refresh(MobileRefreshRequest(refresh_token="old-refresh-token-value-with-enough-length-123456"), response, db)

    assert response.headers["cache-control"] == "no-store"
    assert session.revoked_at is not None
    assert result.access_token == "new-access"
    assert result.refresh_token == "new-refresh"
    assert db.commits == 1


def test_mobile_refresh_replay_revokes_other_active_sessions(monkeypatch):
    now = datetime.now(UTC)
    session = SimpleNamespace(
        id=uuid4(),
        user_id=uuid4(),
        revoked_at=now,
        expires_at=now + timedelta(days=5),
        last_used_at=now,
        created_at=now,
    )
    db = FakeDatabase(session=session)
    monkeypatch.setattr(identity, "hash_refresh_token", lambda _token: "hashed-replayed")

    with pytest.raises(HTTPException) as error:
        identity.mobile_refresh(MobileRefreshRequest(refresh_token="replayed-refresh-token-with-enough-length-123456"), Response(), db)

    assert error.value.status_code == 401
    assert db.executed == 1
    assert db.commits == 1


def test_mobile_logout_revokes_presented_refresh_token(monkeypatch):
    session = SimpleNamespace(revoked_at=None)
    db = FakeDatabase(session=session)
    monkeypatch.setattr(identity, "hash_refresh_token", lambda _token: "hashed-refresh")

    identity.mobile_logout(MobileRefreshRequest(refresh_token="refresh-token-value-with-enough-length-123456"), db)

    assert session.revoked_at is not None
    assert db.commits == 1
