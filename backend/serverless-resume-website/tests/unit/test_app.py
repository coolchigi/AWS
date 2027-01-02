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


def test_increments_the_count_by_one(table):
    """The counter has to go up by exactly one on every call."""
    table.update_item.return_value = {"Attributes": {"viewCount": 42}}

    app.lambda_handler({}, None)

    kwargs = table.update_item.call_args.kwargs

    # The count is added to, so the attribute starts at zero and grows.
    assert kwargs["UpdateExpression"].startswith("ADD ")

    # The placeholder in the update expression names the counter attribute,
    # because the name is a reserved word in DynamoDB expressions.
    attribute = kwargs["UpdateExpression"].split()[1]
    assert kwargs["ExpressionAttributeNames"][attribute] == "viewCount"

    # The value the attribute is added to is the step of the counter.
    value = kwargs["UpdateExpression"].split()[2]
    assert kwargs["ExpressionAttributeValues"][value] == 1
    assert kwargs["ExpressionAttributeValues"] == {":incr": 1}

    # Only the new count comes back, which is what the handler reads.
    assert kwargs["ReturnValues"] == "UPDATED_NEW"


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


def test_returns_500_on_unexpected_error(table):
    """Anything the handler does not expect still has to come back as a 500."""
    table.update_item.side_effect = RuntimeError("something went wrong")

    response = app.lambda_handler({}, None)

    assert response["statusCode"] == 500
    body = json.loads(response["body"])
    assert body["error"] == "Internal server error"
    assert body["message"] == "An unexpected error occurred"


def test_response_has_cors_headers(table):
    table.update_item.return_value = {"Attributes": {"viewCount": 1}}

    response = app.lambda_handler({}, None)

    assert response["headers"]["Access-Control-Allow-Origin"] == "*"
    assert response["headers"]["Access-Control-Allow-Headers"] == "Content-Type"
    assert response["headers"]["Access-Control-Allow-Methods"] == "GET, OPTIONS"
    assert response["headers"]["Content-Type"] == "application/json"
