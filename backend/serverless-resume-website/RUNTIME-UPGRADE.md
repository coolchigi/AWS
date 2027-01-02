# Lambda runtime upgrade: python3.9 to python3.13

This note records what AWS's own documentation says about moving the visitor counter
Lambda from `python3.9` to `python3.13`, and how each recommendation was applied here.
It was written by reading the sources below on 31 December 2026.

## Sources read

- Building Lambda Event Functions with Python
  <https://docs.aws.amazon.com/lambda/latest/dg/lambda-python.html>
- Lambda Event Function runtimes
  <https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html>
- Understanding how Lambda manages runtime updates
  <https://docs.aws.amazon.com/lambda/latest/dg/runtimes-update.html>
- Runtime deprecation
  <https://docs.aws.amazon.com/lambda/latest/dg/runtime-support-policy.html>
- Controlling runtime updates
  <https://docs.aws.amazon.com/lambda/latest/dg/runtime-management-configure-settings.html>
- Working with .zip file archives for Python Lambda Event Functions
  <https://docs.aws.amazon.com/lambda/latest/dg/python-package.html>
- Testing serverless functions in Python
  <https://docs.aws.amazon.com/lambda/latest/dg/python-testing.html>
- Managing AWS Lambda runtime upgrades, AWS Compute Blog, 15 November 2023
  <https://aws.amazon.com/blogs/compute/managing-aws-lambda-runtime-upgrades/>

## Where python3.9 and python3.13 stand today

The runtime deprecation page lists runtimes that have reached end of support. For
python3.9 it gives a deprecation date of 15 December 2025, with function create blocked
on 29 July 2027 and function update blocked on 31 August 2027. The runtime ran on
Amazon Linux 2. Lambda says that after a runtime is deprecated it may no longer apply
security patches, the functions are no longer eligible for technical support, and the
runtime is provided "as-is", without any warranties. It also says that functions on a
deprecated runtime may experience degraded performance or issues, such as a certificate
expiry, that can cause them to stop working properly.

The supported runtimes table lists python3.13 on Amazon Linux 2023 with a deprecation
date of 30 June 2029, function create blocked on 31 July 2029 and function update
blocked on 31 August 2029. The same table no longer lists python3.9 or python3.10 among
the supported runtimes, and it still lists python3.11, which runs on Amazon Linux 2 with
a deprecation date of 30 June 2027.

Both the python3.9 and the python3.13 numbers come from the pages above. The dates AWS
publishes are described on the runtimes page as forecasted and subject to change.

## Python 3.13 specific notes from the same pages

The Python page has a table of features that are disabled in the Lambda managed
runtimes. For Python 3.13 and later it lists the just-in-time compiler, which is
experimental and is not recommended for production workloads, and free threading, which
is disabled in Lambda Python builds. This function is a plain request handler with no
extensions, so neither affects it.

The same page documents a response format change that starts at Python 3.12. In Python
3.12 and later runtimes, functions return Unicode characters as part of their JSON
response, where earlier runtimes return escaped sequences. The page says that when you
upgrade to Python 3.12 or later you might need to adjust your code to account for the new
response format, and that if the caller expects escaped Unicode you must either escape it
in the returning function or adjust the caller to handle the Unicode return.

## Practices AWS recommends, and how they apply here

### Package your dependencies instead of relying on the runtime copy

The runtimes page says that AWS recommends including the SDK modules the code uses,
along with any dependencies, in the deployment package or in a Lambda layer, and to use
the runtime-included SDK only when that is not possible. The runtime updates page says to
package all dependencies where possible, to use runtime-provided SDKs sparingly, and to
avoid overriding system libraries. The Python package page repeats this: AWS recommends
adding all of a function's dependencies to the deployment package, even if versions of
them are included in the Lambda runtime, and says this includes the Boto3 SDK. It warns
that mixing a packaged dependency with a runtime-provided one can cause version
misalignment issues when Lambda updates the runtime.

How this applies: the function code lives in a SAM project with a `CodeUri`, so SAM runs
the pip builder and the dependencies travel with the code. Adding a `requirements.txt`
next to `app.py` that pins boto3 means the deployed function uses a known version of the
SDK instead of whichever one the runtime happens to ship. The Python page says the SDK
version included in the runtime depends on the runtime version and the Region, and the
Python package page says Lambda periodically updates the libraries in the runtime, so
the copy that ships with the runtime is not something this project controls. The
runtime updates page also warns that the boto3 and botocore packages should be deployed
together, which the pinned boto3 does, since it pulls in the matching botocore.

The Python package page also notes that Python 3.12 and later runtimes are built on
Amazon Linux 2023 with glibc 2.34, and that wheels for those runtimes need the
manylinux_2_28 platform tags rather than manylinux2014. The pinned boto3 and botocore
are pure Python, so they install on any of these tags. Any future dependency with
compiled code has to be built for manylinux_2_28 to match python3.13.

### Test the function before and after the upgrade

The blog post recommends running tests against functions when developing locally and
including automated tests as part of the CI/CD pipeline to give confidence in runtime
upgrades. The Python testing page says to use a mix of approaches, including unit tests
with mocks and cloud-based tests, and notes that differences between the local
environment and the deployed environment can cause surprises if you do not test both.

How this applies: this repository already has unit tests for the handler and an
integration test for the deployed endpoint. The CI workflow runs the unit tests on every
pull request. The upgrade therefore has to keep that step working, which is the reason
the workflow's Python version is part of this change. The integration test stays out of
the pull request workflow because the deployed API URL is not known there.

### Upgrade the whole delivery path

The blog post says that moving from one major version of the language runtime to another
is a customer-driven operation, and that AWS cannot guarantee backward compatibility
between major versions. It also recommends using infrastructure as code tools to build
and manage Lambda functions, which makes upgrades easier.

How this applies: the runtime identifier lives in `template.yaml`, and the Python version
that builds and tests the function lives in `.github/workflows/backend-deploy.yaml`.
Both had to move to 3.13. Leaving the workflow on 3.9 would have meant testing the
function on one Python version and running it on another.

### Update the runtime on the default version and keep a rollback path

The blog post explains that you cannot update the runtime major version for a published
function version, so the runtime change has to be made on `$LATEST`. The runtime updates
page says Lambda applies runtime version updates in two phases, first on function create
or update and then to the remaining functions in Auto mode. The runtime management page
describes the Manual update mode, which pins a specific runtime version ARN and lets you
roll back to an earlier runtime version in the rare case of a compatibility problem.

How this applies: this project does not publish function versions and does not use an
alias, so the template deploy updates `$LATEST` directly. The rollback path for this
project is therefore to revert the `Runtime` value in `template.yaml` and redeploy. The
python3.9 runtime is deprecated but not yet blocked for updates, so that rollback stays
available until the block function update date AWS publishes.

### Note the graceful shutdown behaviour for extensions

The Python page says that Python 3.12 and later runtimes send a SIGTERM signal to the
runtime and a SHUTDOWN event to each registered external extension, and that you can
catch SIGTERM in the function and clean up resources such as database connections.

How this applies: this function has no external extensions and opens no long lived
connections. The DynamoDB resource it creates is managed by boto3 and used inside a
single invocation, so there is nothing to clean up on shutdown. No code change was
needed for this.

## Changes made in this repository

- `backend/serverless-resume-website/template.yaml`: the runtime is now `python3.13`.
- `backend/serverless-resume-website/serverless_web/resumeLambdaFunction/requirements.txt`:
  new file that pins boto3, so the deployed function carries its own SDK instead of
  depending on the copy the runtime provides.
- `.github/workflows/backend-deploy.yaml`: the workflow sets up Python 3.13, which matches
  the runtime the template declares and is a version the current SAM CLI supports.

## Notes on the response format change

The handler returns the visitor count as a JSON number, and the error responses return
ASCII only text. The unit test asserts `json.loads(response["body"]) == 42`, which
holds whether the runtime sends the value escaped or unescaped, because the count is an
integer and the error strings contain no non-ASCII characters. The frontend reads the
body with `Number(await response.json())`, which parses the same value in both cases. No
code change was needed for the Python 3.12 response format change.
