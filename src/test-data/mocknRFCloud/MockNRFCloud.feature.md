# nRF Cloud API mock steps

## Mock the device state

Given there is this device shadow data for `some-device` in nRF Cloud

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

## Header names of requests are matched case-insensitively

Then the nRF Cloud API should have been called with

```
PATCH /v1/devices/some-device/state HTTP/1.1
content-type: application/json
x-request-id: 42

{"desired":{"foo":"bar"}}
```

## The Authorization header is matched case-insensitively

Then the shadow for `some-device` has been requested
