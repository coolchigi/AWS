"""Integration test for the visitor counter behind API Gateway.

The unit tests in tests/unit cover the Lambda handler on its own. This file
checks the API as it is actually deployed: the endpoint, the CORS headers and
the JSON body the browser receives.

The test needs the url of a deployed API, so it is skipped unless API_URL is
set in the environment. Point it at a deployed endpoint and run it with:

    API_URL=https://example.execute-api.us-east-1.amazonaws.com/Prod/counter \
        python -m pytest tests/integration -q

It is kept out of the workflow that runs on every pull request, because the
url of the deployed API is not known there.
"""

import json
import os
import urllib.request

import pytest

API_URL = os.environ.get("API_URL")


def fetch(url):
    """Calls the API and returns the response with its body as bytes."""
    request = urllib.request.Request(url, headers={"Accept": "application/json"})

    with urllib.request.urlopen(request, timeout=30) as response:
        return response.status, dict(response.headers), response.read()


@pytest.mark.skipif(not API_URL, reason="API_URL is not set, so there is no deployed API to call")
def test_api_returns_the_count():
    status, headers, body = fetch(API_URL)

    assert status == 200

    # The browser reads the count from a cross origin request, so the headers
    # have to let the request through.
    assert headers["Access-Control-Allow-Origin"] == "*"
    assert headers["Access-Control-Allow-Headers"] == "Content-Type"
    assert headers["Access-Control-Allow-Methods"] == "GET, OPTIONS"
    assert headers["Content-Type"] == "application/json"

    # The body is the count on its own, so the frontend can read it as a number.
    count = json.loads(body)
    assert isinstance(count, int)
    assert not isinstance(count, bool)
    assert count > 0


@pytest.mark.skipif(not API_URL, reason="API_URL is not set, so there is no deployed API to call")
def test_count_goes_up_on_every_call():
    """Every call counts as a visit, so two calls give two different counts."""
    first_status, _, first_body = fetch(API_URL)
    second_status, _, second_body = fetch(API_URL)

    assert first_status == 200
    assert second_status == 200

    first_count = json.loads(first_body)
    second_count = json.loads(second_body)

    assert second_count > first_count
