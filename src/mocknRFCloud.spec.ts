import {
	PutItemCommand,
	QueryCommand,
	ScanCommand,
	type DynamoDBClient,
} from '@aws-sdk/client-dynamodb'
import { GetParametersByPathCommand, type SSMClient } from '@aws-sdk/client-ssm'
import { marshall, unmarshall } from '@aws-sdk/util-dynamodb'
import { runFolder } from '@bifravst/bdd-markdown'
import assert from 'node:assert/strict'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { steps } from './mocknRFCloud.ts'
const __dirname = fileURLToPath(new URL('.', import.meta.url))

const stackName = 'test-stack'
const prefix = 'nrfcloud-api'
const organizationAuthToken = 'oat_18By8mEdkEj666666666666kIt9HwsMZ'
const organizationSlug = 'nordic-semiconductor-asa123456'
const projectSlug = 'hello-nrfcloud-com'
const statePath = `${prefix}/v1/organizations/${organizationSlug}/projects/${projectSlug}/long-range/devices/some-device/state`

const ssm = {
	send: async (command: unknown) => {
		assert.ok(command instanceof GetParametersByPathCommand)
		const settingsPath = `/${stackName}/thirdParty/nordic`
		assert.equal(command.input.Path, settingsPath)
		return {
			Parameters: Object.entries({
				organizationAuthToken,
				organizationSlug,
				projectSlug,
			}).map(([property, Value]) => ({
				Name: `${settingsPath}/${property}`,
				Value,
			})),
		}
	},
} as unknown as SSMClient

const mockedResponses: Record<string, any>[] = []

const db = {
	send: async (command: unknown) => {
		// there is this device shadow data for `some-device` in nRF Cloud
		if (command instanceof PutItemCommand) {
			mockedResponses.push(unmarshall(command.input.Item ?? {}))
			return {}
		}
		// the nRF Cloud API should have been called with
		if (command instanceof QueryCommand)
			return {
				Items: [
					marshall({
						body: JSON.stringify({ desired: { foo: 'bar' } }),
						headers: JSON.stringify({
							'Content-Type': 'application/json',
							'X-Request-ID': '42',
						}),
					}),
				],
			}
		// the shadow for `some-device` has been requested
		if (command instanceof ScanCommand) {
			assert.equal(
				command.input.ExpressionAttributeValues?.[':path']?.S,
				statePath,
			)
			assert.equal(
				command.input.ExpressionAttributeValues?.[':method']?.S,
				'GET',
			)
			return {
				Items: [
					marshall({
						timestamp: new Date().toISOString(),
						headers: JSON.stringify({
							Authorization: `Bearer ${organizationAuthToken}`,
						}),
					}),
				],
			}
		}
		throw new Error(`Unexpected command: ${command?.constructor.name}`)
	},
} as unknown as DynamoDBClient

void describe('nRF Cloud API mock', () => {
	void it('should run the nRF Cloud API mock steps', async () => {
		const runner = await runFolder({
			folder: path.join(__dirname, 'test-data', 'mocknRFCloud'),
			name: 'nRF Cloud API mock',
		})
		runner.addStepRunners(
			...steps({
				db,
				responsesTableName: 'responses',
				requestsTableName: 'requests',
				ssm,
				stackName,
				prefix,
			}),
		)
		const result = await runner.run({})
		assert.equal(result.ok, true)

		assert.equal(mockedResponses.length, 1)
		const [shadowResponse] = mockedResponses
		assert.equal(shadowResponse?.methodPathQuery, `GET ${statePath}`)
		assert.equal(shadowResponse?.statusCode, 200)
		assert.equal(shadowResponse?.keep, true)
		assert.equal(shadowResponse?.queryParams, undefined)
		const [headers, body] = (shadowResponse?.body as string).split('\n\n')
		assert.equal(headers, 'Content-Type: application/json')
		assert.deepEqual(JSON.parse(body ?? ''), {
			reported: { dev: { v: { imei: '352656100248049' } } },
			desired: {},
			metadata: {
				reported: { dev: { v: { imei: { timestamp: 1716801888 } } } },
			},
			version: 42,
		})
	})
})
