"""Tests that the declared runtime and the build environment stay in step.

AWS recommends proactive guardrails so that functions are only created on
supported runtimes. The two places that have to agree are the runtime in the
SAM template and the Python version the CI workflow builds and tests with.
When they drift apart, the tests run on one Python version and the function
runs on another, which is how the python3.9 to python3.13 upgrade broke CI.
"""

import os
import re
import sys
from unittest.mock import MagicMock, patch

import pytest

# The handler module builds a boto3 resource on import, which needs a region.
# These values have to be in place before the import below.
os.environ["AWS_DEFAULT_REGION"] = "us-east-1"
os.environ["AWS_REGION"] = "us-east-1"
os.environ.setdefault("AWS_ACCESS_KEY_ID", "testing")
os.environ.setdefault("AWS_SECRET_ACCESS_KEY", "testing")
os.environ.setdefault("AWS_SESSION_TOKEN", "testing")

BACKEND_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SITE_ROOT = os.path.dirname(os.path.dirname(BACKEND_ROOT))

if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

from serverless_web.resumeLambdaFunction import app  # noqa: E402

TEMPLATE_PATH = os.path.join(BACKEND_ROOT, "template.yaml")
WORKFLOW_PATH = os.path.join(SITE_ROOT, ".github", "workflows", "backend-deploy.yaml")


def read(path):
    with open(path, encoding="utf-8") as handle:
        return handle.read()


@pytest.fixture
def table():
    """Replaces the module level DynamoDB table with a mock."""
    mock_table = MagicMock()
    with patch.object(app, "table", mock_table):
        yield mock_table


def declared_runtimes():
    """Every runtime identifier the template declares for a Lambda function."""
    return re.findall(r"^\s*Runtime:\s*(\S+)\s*$", read(TEMPLATE_PATH), re.MULTILINE)


def workflow_python_version():
    """The Python version the backend workflow sets up."""
    match = re.search(r"python-version:\s*['\"]?([\d.]+)", read(WORKFLOW_PATH))
    assert match, "the backend workflow does not set a python-version"
    return match.group(1)


def test_function_runs_on_python_3_13():
    """The visitor counter runs on a supported runtime."""
    assert declared_runtimes() == ["python3.13"]


def test_workflow_builds_with_the_same_python_version():
    """CI tests the function on the Python version the function runs on."""
    runtime = declared_runtimes()[0]
    assert runtime.startswith("python")
    assert workflow_python_version() == runtime.removeprefix("python")


def test_dependencies_are_declared_for_the_function():
    """The SDK travels with the code instead of coming from the runtime."""
    requirements = os.path.join(
        BACKEND_ROOT, "serverless_web", "resumeLambdaFunction", "requirements.txt"
    )
    assert os.path.exists(requirements), "the function has no requirements.txt"
    assert "boto3" in read(requirements)


def test_response_body_is_a_plain_json_number(table):
    """The body stays a bare number, so the browser can read it with Number().

    Python 3.12 and later runtimes return Unicode characters as part of the JSON
    response where earlier runtimes returned escaped sequences. The count is an
    integer, so the body has to keep its plain form for the frontend either way.
    """
    table.update_item.return_value = {"Attributes": {"viewCount": 42}}

    response = app.lambda_handler({}, None)

    assert response["body"] == "42"
