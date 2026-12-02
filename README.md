# Step definitions for BDD Markdown [![npm version](https://img.shields.io/npm/v/@hello.nrfcloud.com/bdd-markdown-steps.svg)](https://www.npmjs.com/package/@hello.nrfcloud.com/bdd-markdown-steps)

[![GitHub Actions](https://github.com/hello-nrfcloud/bdd-markdown-steps/workflows/Test%20and%20Release/badge.svg)](https://github.com/hello-nrfcloud/bdd-markdown-steps/actions)
[![semantic-release](https://img.shields.io/badge/%20%20%F0%9F%93%A6%F0%9F%9A%80-semantic--release-e10079.svg)](https://github.com/semantic-release/semantic-release)
[![Renovate](https://img.shields.io/badge/renovate-enabled-brightgreen.svg)](https://renovatebot.com)
[![@commitlint/config-conventional](https://img.shields.io/badge/%40commitlint-config--conventional-brightgreen)](https://github.com/conventional-changelog/commitlint/tree/master/@commitlint/config-conventional)
[![code style: prettier](https://img.shields.io/badge/code_style-prettier-ff69b4.svg)](https://github.com/prettier/prettier/)
[![ESLint: TypeScript](https://img.shields.io/badge/ESLint-TypeScript-blue.svg)](https://github.com/typescript-eslint/typescript-eslint)

Step definitions for
[BDD Markdown](https://github.com/NordicSemiconductor/bdd-markdown-js).

## Installation

    npm i --save --save-exact @hello.nrfcloud.com/bdd-markdown-steps

## Node & NPM

This project requires Node.js `>=24` and npm `>=12.0.2 <13` (enforced via
`check-node-version` on `npm install` and `npm ci`).

The check is skipped during `npm publish` and `npm pack`, because
`semantic-release` bundles its own npm (`@semantic-release/npm` depends on
`npm@^11.6.2`) and runs the publish with that version rather than the one
installed in CI.

## nRF Cloud API mock steps

`steps()` from `@hello.nrfcloud.com/bdd-markdown-steps/mocknRFCloud` mocks the
nRF Cloud API using
[`@bifravst/http-api-mock`](https://github.com/bifravst/http-api-mock).

```ts
import { steps as mocknRFCloudSteps } from "@hello.nrfcloud.com/bdd-markdown-steps/mocknRFCloud";

runner.addStepRunners(
  ...mocknRFCloudSteps({
    db, // DynamoDBClient
    responsesTableName,
    requestsTableName,
    ssm, // SSMClient
    stackName,
    prefix: "api.nrfcloud.com",
    account: "nordic", // optional, defaults to 'nordic'
  }),
);
```

The organization auth token, the organization slug and the project slug are read
from SSM using `getProjectAPISettings()` from
[`@hello.nrfcloud.com/nrfcloud-api-helpers`](https://github.com/hello-nrfcloud/nrfcloud-api-helpers)
(`/<stackName>/thirdParty/<account>/{organizationAuthToken,organizationSlug,projectSlug}`).

### `there is this device shadow data for <deviceId> in nRF Cloud`

Mocks the response for
`GET <prefix>/v1/organizations/<organizationSlug>/projects/<projectSlug>/long-range/devices/<deviceId>/state`
for 5 minutes. The code block is returned as the `application/json` body and
contains the device state:

````markdown
Given there is this device shadow data for `${deviceId}` in nRF Cloud

```json
{
  "reported": { "dev": { "v": { "imei": "352656100248049" } } },
  "desired": {},
  "metadata": {
    "reported": { "dev": { "v": { "imei": { "timestamp": 1716801888 } } } }
  },
  "version": 42
}
```
````

`delta` is optional.

### `the shadow for <deviceId> has been requested`

Asserts that the device state endpoint (see above) was called within the last 5
minutes using the organization auth token in the `Authorization` header. Retries
up to 5 times.

```markdown
Then the shadow for `${deviceId}` has been requested
```

### `the nRF Cloud API should have been called with`

Asserts that a request matching the HTTP request in the code block was made.

### `this nRF Cloud API request is queued for a <methodPathQuery> request`

Queues the HTTP response in the code block for the given request.
