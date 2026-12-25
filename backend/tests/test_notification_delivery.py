import os
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, Mock, patch

from notifications import repository, scheduler, service
from notifications.schema import CREATE_PUSH_SUBSCRIPTIONS_TABLE


def expo_repository_mocks():
    return {
        "pet_can_notify": AsyncMock(return_value=True),
        "reserve_expo_delivery": AsyncMock(return_value=True),
        "reserve_delivery": AsyncMock(),
        "expo_token_state": AsyncMock(return_value={"is_active": True}),
        "finish_expo_delivery": AsyncMock(),
        "release_unsent_expo_delivery": AsyncMock(),
        "unsubscribe_expo_token": AsyncMock(),
    }


class NotificationDeliveryTests(unittest.IsolatedAsyncioTestCase):
    async def test_expo_uses_expo_delivery_and_android_channel(self):
        mocks = expo_repository_mocks()
        send_expo = Mock(return_value="ok")
        with patch.multiple(repository, **mocks), patch.object(service, "_send_expo", send_expo):
            report = await service.send_to_expo_recipients(
                7, [{"token": "test-token"}], "Title", "Body", "/"
            )

        self.assertEqual(report["sent"], 1)
        self.assertEqual(report["retry"], 0)
        mocks["reserve_expo_delivery"].assert_awaited_once_with(7, "test-token", 1)
        mocks["reserve_delivery"].assert_not_awaited()
        mocks["finish_expo_delivery"].assert_awaited_once_with(7, "test-token", 1, "sent")
        message = send_expo.call_args.args[1]
        self.assertEqual(message["channelId"], "pet-alerts")

    async def test_expo_transient_error_releases_delivery_for_retry(self):
        mocks = expo_repository_mocks()
        send_expo = Mock(side_effect=OSError("temporary network failure"))
        with patch.multiple(repository, **mocks), patch.object(service, "_send_expo", send_expo):
            report = await service.send_to_expo_recipients(
                7, [{"token": "test-token"}], "Title", "Body", "/"
            )

        self.assertEqual(report["failed"], 1)
        self.assertEqual(report["retry"], 1)
        mocks["release_unsent_expo_delivery"].assert_awaited_once_with(7, "test-token", 1)
        mocks["finish_expo_delivery"].assert_not_awaited()

    async def test_web_transient_error_releases_delivery_for_retry(self):
        mocks = {
            "pet_can_notify": AsyncMock(return_value=True),
            "reserve_delivery": AsyncMock(return_value=True),
            "subscription_state": AsyncMock(return_value={"is_active": True}),
            "release_unsent_delivery": AsyncMock(),
            "finish_delivery": AsyncMock(),
        }
        with (
            patch.multiple(repository, **mocks),
            patch.object(service, "_private_key", return_value="test-key"),
            patch.object(service, "_send", Mock(side_effect=OSError("timeout"))),
            patch.dict(os.environ, {"VAPID_CLAIMS_SUB": "mailto:test@example.com"}),
        ):
            report = await service.send_to_recipients(
                7,
                [{"endpoint": "https://example.invalid/push", "p256dh": "key", "auth": "auth"}],
                "Title",
                "Body",
                "/",
            )

        self.assertEqual(report["failed"], 1)
        self.assertEqual(report["retry"], 1)
        mocks["release_unsent_delivery"].assert_awaited_once_with(
            7, "https://example.invalid/push", 1
        )
        mocks["finish_delivery"].assert_not_awaited()

    async def test_scheduler_does_not_finish_stage_with_retry(self):
        now = datetime.now(timezone.utc)
        campaign = {
            "pet_id": 7,
            "latitude": 55.0,
            "longitude": 37.0,
            "published_at": now - timedelta(seconds=31),
            "last_stage": 0,
            "report_type": "lost",
        }
        finish_stage = AsyncMock()
        with (
            patch.object(repository, "get_campaigns", AsyncMock(return_value=[campaign])),
            patch.object(
                scheduler,
                "send_announcement",
                AsyncMock(return_value={"selected": 1, "sent": 0, "skipped": 0, "failed": 1, "retry": 1}),
            ),
            patch.object(repository, "finish_stage", finish_stage),
        ):
            reports = await scheduler.run_due_campaigns(now=now)

        self.assertEqual(reports[0]["retry"], 1)
        finish_stage.assert_not_awaited()

    async def test_scheduler_finishes_stage_without_retry(self):
        now = datetime.now(timezone.utc)
        campaign = {
            "pet_id": 7,
            "latitude": 55.0,
            "longitude": 37.0,
            "published_at": now - timedelta(seconds=31),
            "last_stage": 0,
            "report_type": "lost",
        }
        finish_stage = AsyncMock()
        with (
            patch.object(repository, "get_campaigns", AsyncMock(return_value=[campaign])),
            patch.object(
                scheduler,
                "send_announcement",
                AsyncMock(return_value={"selected": 1, "sent": 1, "skipped": 0, "failed": 0, "retry": 0}),
            ),
            patch.object(repository, "finish_stage", finish_stage),
        ):
            await scheduler.run_due_campaigns(now=now)

        finish_stage.assert_awaited_once_with(7, 1)

    async def test_campaign_sync_fills_publication_and_inserts_missing_campaigns(self):
        connection = AsyncMock()
        await repository._sync_campaigns(connection)

        queries = [call.args[0] for call in connection.execute.await_args_list]
        self.assertEqual(len(queries), 2)
        self.assertIn("SET published_at=NOW()", queries[0])
        self.assertIn("INSERT INTO push_campaigns", queries[1])
        self.assertIn("ON CONFLICT (pet_id) DO NOTHING", queries[1])

    def test_expo_delivery_schema_references_expo_tokens(self):
        self.assertIn("CREATE TABLE IF NOT EXISTS expo_push_deliveries", CREATE_PUSH_SUBSCRIPTIONS_TABLE)
        self.assertIn("REFERENCES expo_push_tokens(token)", CREATE_PUSH_SUBSCRIPTIONS_TABLE)
        self.assertIn("CREATE TABLE IF NOT EXISTS expo_push_recipients", CREATE_PUSH_SUBSCRIPTIONS_TABLE)


if __name__ == "__main__":
    unittest.main()
