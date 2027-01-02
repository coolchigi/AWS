# Backend: visitor counter

The serverless backend of the site. It counts the visits to the resume and hands the
number back to the frontend. It is an AWS SAM project.

## What it is

- `serverless_web/resumeLambdaFunction/app.py`: the Lambda function (`ResumePutCountFunction`).
  Every call adds 1 to the `viewCount` attribute of the `viewCount` item in DynamoDB and
  returns the new value as a plain JSON number, with CORS headers so the browser can read
  it cross origin.
- `template.yaml`: the SAM template. It declares the function (handler `app.lambda_handler`,
  runtime `python3.13`) and `CounterTable`, a DynamoDB table named `visitorsCountTable` keyed
  on the string attribute `ID`. An `Api` event on `GET /counter` puts the counter at the
  `ApiUrl` output plus `/counter`, the base URL of the deployed API.
- `samconfig.toml`: SAM CLI deploy settings (stack `serverless-resume-web-app`, region `us-east-1`).

## How it is deployed

Deploys go through the SAM CLI. `.github/workflows/backend-deploy.yaml` runs on pull requests
to `main`, on pushes to `main` that touch this folder, and on a manual `workflow_dispatch`.
It sets up Python 3.13, installs `tests/requirements.txt`, runs the unit tests, then runs
`sam build`. On `main` or a manual `workflow_dispatch` it configures AWS credentials, runs
`sam deploy`, then curls `<ApiUrl>/counter` as a health check. A local deploy is the same:
`sam build` then `sam deploy`.

## Tests

```bash
cd backend/serverless-resume-website
pip install -r tests/requirements.txt
python3 -m pytest tests -q
```

The unit tests under `tests/unit` mock DynamoDB, so they never touch AWS.
`tests/unit/test_runtime_config.py` also checks that the runtime in `template.yaml` and the
Python version in the workflow stay in step. `tests/integration/test_api_gateway.py` calls a
deployed API and is skipped unless `API_URL` is set:

```bash
API_URL=https://<api-id>.execute-api.us-east-1.amazonaws.com/Prod/counter \
    python3 -m pytest tests/integration -q
```

Every call to that endpoint counts as a visit, so running the integration test adds to the
live visitor count.

## Runtime

The function runs on `python3.13`, which AWS deprecates on 30 June 2029.

`serverless_web/resumeLambdaFunction/requirements.txt` pins `boto3`. The runtime ships its
own copy of the SDK, but AWS recommends packaging the SDK with the code. Pinning it keeps
the deployed function on a known version and avoids mixing a packaged dependency with the
runtime's own copy. Any future dependency with compiled code has to be built for Amazon
Linux 2023, which is what python3.13 runs on, meaning wheels tagged `manylinux_2_28` rather
than `manylinux2014`. boto3 and botocore are pure Python, so they install without trouble.

To roll back, change the `Runtime` value in `template.yaml` and redeploy. The project
publishes no function versions and uses no alias, so a template deploy updates `$LATEST`
directly. PR #19 has the full reasoning: https://github.com/coolchigi/AWS/pull/19
