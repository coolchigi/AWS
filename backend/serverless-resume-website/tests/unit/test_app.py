"""Unit tests for the visitor count Lambda function.

The handler module creates a DynamoDB resource at import time, so a fake region
and fake credentials are set before the import. Every AWS call is replaced with
a mock, so these tests never touch the network.
"""

import json
import os
import sys
from unittest.mock import MagicMock, patch

import pytest
from botocore.exceptions import ClientError

# The handler module builds a boto3 resource on import, which needs a region.
# These values have to be in place before the import below.
os.environ["AWS_DEFAULT_REGION"] = "us-east-1"
os.environ["AWS_REGION"] = "us-east-1"
os.environ.setdefault("AWS_ACCESS_KEY_ID", "testing")
os.environ.setdefault("AWS_SECRET_ACCESS_KEY", "testing")
os.environ.setdefault("AWS_SESSION_TOKEN", "testing")

BACKEND_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

from serverless_web.resumeLambdaFunction import app  # noqa: E402


@pytest.fixture
def table():
    """Replaces the module level DynamoDB table with a mock."""
    mock_table = MagicMock()
    with patch.object(app, "table", mock_table):
        yield mock_table


def test_returns_updated_count(table):
    table.update_item.return_value = {"Attributes": {"viewCount": 42}}

    response = app.lambda_handler({}, None)

    assert response["statusCode"] == 200
    assert json.loads(response["body"]) == 42
    table.update_item.assert_called_once()
    assert table.update_item.call_args.kwargs["Key"] == {"ID": "viewCount"}
    table.get_item.assert_not_called()


def test_falls_back_to_get_item_when_viewcount_missing(table):
    table.update_item.return_value = {"Attributes": {}}
    table.get_item.return_value = {"Item": {"viewCount": 7}}

    response = app.lambda_handler({}, None)

    assert response["statusCode"] == 200
    assert json.loads(response["body"]) == 7
    table.get_item.assert_called_once_with(Key={"ID": "viewCount"})


def test_returns_500_when_count_is_not_initialized(table):
    table.update_item.return_value = {"Attributes": {}}
    table.get_item.return_value = {}

    response = app.lambda_handler({}, None)

    assert response["statusCode"] == 500
    assert json.loads(response["body"])["error"] == "Invalid data"


def test_returns_500_on_client_error(table):
    error = ClientError(
        {"Error": {"Code": "InternalServerError", "Message": "DynamoDB is unavailable"}},
        "UpdateItem",
    )
    table.update_item.side_effect = error

    response = app.lambda_handler({}, None)

    assert response["statusCode"] == 500
    body = json.loads(response["body"])
    assert body["error"] == "Failed to update visitor count"
    assert body["message"] == "Database error occurred"


def test_response_has_cors_headers(table):
    table.update_item.return_value = {"Attributes": {"viewCount": 1}}

    response = app.lambda_handler({}, None)

    assert response["headers"]["Access-Control-Allow-Origin"] == "*"
    assert response["headers"]["Access-Control-Allow-Headers"] == "Content-Type"
    assert response["headers"]["Access-Control-Allow-Methods"] == "GET, OPTIONS"
    assert response["headers"]["Content-Type"] == "application/json"
