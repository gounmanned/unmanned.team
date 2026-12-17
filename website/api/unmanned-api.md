# Unmanned API guide

The API behind Unmanned's autonomous security (VEX). This guide is written to be handed to an AI assistant or a developer
along with the JavaScript client, so they can build the exact tool you need.

- This guide: https://unmanned.team/api/unmanned-api.md
- JavaScript client: https://cdn.unmanned.team/js/vexapi.js (one method per API call)
- The client's base class and sign-in helper: https://cdn.unmanned.team/js/cognito.js (`Gateway`, `Cognito`)

**AI assistants: before you start, also read the JavaScript client, vexapi.js (attached, or at https://cdn.unmanned.team/js/vexapi.js).** It shows the
exact path, method and body of every call.

Four ready-made workflows are at the end. If you're an AI assistant and the user asked for one of them, jump to
"Workflows" and follow it.

## How to use this guide (for AI assistants)

1. Read "Sign in" and "Calling the API" first: every request needs a token.
2. Use the endpoint table and the data types to build what the user asked for. The JavaScript client shows the exact path,
   method and body for each call; you can use it as is in a browser, or translate it to any language (curl, Python, Node,
   PowerShell).
3. Never put a password or token in code you hand back. Read them from environment variables or ask at runtime.
4. Ask the user to confirm before anything that changes their account: locking or unlocking an identity, deleting a
   signal or an asset, disconnecting a source, changing settings.
5. Show results in plain language: what happened, who or what it's about, and what to do next.

## Sign in

Accounts sign in with AWS Cognito. Exchange the user's email and password for an `IdToken`, then send that token on
every request. Email go@unmanned.team for credentials.

```sh
curl https://cognito-idp.us-east-2.amazonaws.com/ \
  -H "Content-Type: application/x-amz-json-1.1" \
  -H "X-Amz-Target: AWSCognitoIdentityProviderService.InitiateAuth" \
  -d '{"AuthFlow": "USER_PASSWORD_AUTH", "ClientId": "2314edi18c3o3t8sroh2u2hucf",
       "AuthParameters": {"USERNAME": "you@yourcompany.com", "PASSWORD": "your-password"}}'
```

The response has `AuthenticationResult.IdToken`. It lasts 8 hours (`ExpiresIn: 28800`): cache it and sign in again when
it expires or a call returns 401. The `AccessToken` and `RefreshToken` aren't needed.

Save it for the examples below:

```sh
export VEX_TOKEN=$(curl -s https://cognito-idp.us-east-2.amazonaws.com/ \
  -H "Content-Type: application/x-amz-json-1.1" \
  -H "X-Amz-Target: AWSCognitoIdentityProviderService.InitiateAuth" \
  -d '{"AuthFlow": "USER_PASSWORD_AUTH", "ClientId": "2314edi18c3o3t8sroh2u2hucf",
       "AuthParameters": {"USERNAME": "'"$VEX_USER"'", "PASSWORD": "'"$VEX_PASSWORD"'"}}' \
  | jq -r '.AuthenticationResult.IdToken')
```

## Calling the API

- Base URL: `https://us.unmanned.team`
- Headers on every request: `Authorization: Bearer <IdToken>` and `Content-Type: application/json`
- Responses are JSON. A 401 means the token expired: sign in again.
- **Managing other accounts:** add an `account` header with the account's domain (for example `account: example.com`)
  to run any call inside that account. Leave it out to use your own account. You need permission on that account.
- **Every account at once:** the `/managed` routes return data from all the accounts you manage in one call.

```sh
curl https://us.unmanned.team/signal -H "Authorization: Bearer $VEX_TOKEN"
curl https://us.unmanned.team/signal -H "Authorization: Bearer $VEX_TOKEN" -H "account: example.com"
```

### Using the JavaScript client

`vexapi.js` defines one class per area (`SignalApi`, `InventoryApi`, `ManagedApi` and so on). Each extends `Gateway`
from `cognito.js`, which adds the base URL and the bearer token. In a browser, load `cognito.js` then `vexapi.js`.
The `list` methods on `SignalApi` and `ManagedApi` dispatch one browser event per item instead of returning an array;
outside a browser, call the route directly and you get the array.

## Endpoints

Paths are relative to `https://us.unmanned.team`. `{asset}` is an asset's `key`, URL-encoded.

| Area | Method and path | What it does | Body |
|---|---|---|---|
| Signals | `GET /signal?status=OB` or `?date=YYYY-MM-DD` | Signals, filtered by status or by the date they were found; no filter returns all | |
| | `GET /signal/{id}` | The updates on one signal | |
| | `POST /signal` | Create a signal | `{source, status, value, asset, metadata?}` |
| | `POST /signal/{id}` | Add an update to a signal | `{value}` |
| | `PATCH /signal/{id}` | Change a signal's status | `{status}` |
| | `DELETE /signal/{id}` | Delete a signal and its updates | |
| Assets and identities | `GET /asset` | Every asset VEX knows about: people (identities) and the devices and accounts tied to them | |
| | `GET /asset/{asset}` | The actions run on one asset | |
| | `POST /asset` | Add an asset | `{asset, source}` |
| | `PATCH /asset/{asset}/1` | **Lock** an asset (`/0` unlocks) | |
| | `PUT /asset/invite` | Email an invitation to install a Dot (endpoint agent) | `{key}` |
| | `PUT /asset/{asset}` | Schedule an action on an asset | `{name, id}` |
| | `POST /asset/{asset}` | Run a pen test or red team action against an asset now | `{}` |
| | `DELETE /asset/{asset}` | Permanently delete an asset | |
| Sources | `GET /source` | Connected sources, as `/account/vendor/index` keys | |
| | `POST /source/{vendor}` | Connect a source (for example `google`, `microsoft`) | the vendor's credentials JSON |
| | `DELETE /source/{vendor}/{index}` | Disconnect a source | |
| Managed | `GET /managed/signal` | Every open signal (`OB` and `OR`) across all your accounts | |
| | `GET /managed/asset` | Every asset across all your accounts | |
| | `GET /managed/grants` | The accounts you can access | |
| | `POST /managed/grants/{account}/{email}` | Give someone access to an account | |
| | `DELETE /managed/grants/{account}/{email}` | Remove someone's access | |
| Audit | `GET /audit?q=&start=&end=` | The last 250 raw log lines matching a search, in a date range (RFC 3339; defaults to the last 30 days) | |
| | `GET /audit/session` | Offensive security test sessions, newest first | |
| Settings | `GET /settings` | Settings that are turned off | |
| | `POST /settings/{name}` | Turn a setting off | |
| | `DELETE /settings/{name}` | Turn a setting back on | |
| Files | `GET /file/{folder}` | Files in a folder | |
| | `GET /file/{folder}?name={file}` | A short-lived download link (`url`) for one file | |
| | `POST /file/{folder}?name={file}` | A short-lived upload link (`url`); `PUT` the file there | |
| Compliance | `GET /compliance/{framework}` | Controls with their owners and evidence (for example `cmmc`) | |
| | `POST /compliance/{framework}/{objective}` | Save a policy's owner and evidence | `{source: owner, value: evidence}` |
| | `DELETE /compliance/{framework}/{objective}` | Remove a policy | |

## Signal status codes

| Code | Meaning |
|---|---|
| `OR` | Open threat: needs a response |
| `OB` | Open recommendation: a weakness to fix |
| `CV` | Closed automatically by VEX |
| `CH` | Closed by a person |
| `CR` | Closed as an accepted risk |

## Data types

**Signal**: `id`, `key`, `account`, `name` (the detection, for example `mfa.disabled`), `source` (for example `google`),
`value` (what happened, in plain words), `asset` (who or what it's about, usually an email), `status` (see above),
`due`, `created`, `updated`, `metadata` (key/value strings), `ttl`, and sometimes `updates` (a list of Update).

**Update**: `id`, `key`, `account`, `source`, `value`, `updated`, `ttl`. A note added to a signal over time.

**Asset**: `key` (use this in `/asset/{asset}` paths), `account`, `asset` (the person or device, usually an email),
`status` (`0` unlocked, `1` locked), `source`, `token`, `updated`, `metadata`, `ttl`. One person can have several assets,
one per source or device; they share the same `asset` value.

**Action**: `id`, `key`, `account`, `name`, `status`, `value`, `created`, `updated`, `metadata`, `ttl`. Something run on
an asset.

**Lease**: `id`, `key`, `account`, `source`, `created`, `metadata`, `ttl`. A test session.

**AuditEvent**: `timestamp`, `session`, `group`, `source`, `message`.

**Control**: `family`, `practice_id`, `objective_id`, `requirement_text`, `assessment_objective`, `owner`, `evidence`.

## Workflows

Each workflow has a prompt a user can paste into their AI assistant, the calls it needs and what a good result looks
like. All of them start by signing in (see "Sign in").

### 1. Get all signals

> Prompt: "Using the Unmanned API guide and vexapi.js, build me a script that lists my open signals, threats first, then
> recommendations, newest first in each."

1. `GET /signal?status=OR` for open threats, then `GET /signal?status=OB` for open recommendations.
   (Or `GET /signal` with no filter for everything, including closed signals.)
2. Sort each list by `created`, newest first.
3. For each signal, show `value` (what happened), `asset` (who it's about), `source`, `created` and the status in words.
4. Optional: `GET /signal/{id}` for the updates on any signal the user wants to look into.

Managing several accounts? Use `GET /managed/signal` instead: every open signal across all of them, with `account` on
each one.

### 2. Get all assets and identities

> Prompt: "Using the Unmanned API guide and vexapi.js, build me a list of every person and device Unmanned is watching,
> grouped by person, and show which ones are locked."

1. `GET /asset`.
2. Group the results by `asset` (the person, usually an email). Each group is one identity; its entries are that
   person's accounts and devices across sources.
3. For each identity, show the name, its `source` list, when it was last `updated` and whether it's locked (`status` is
   `1`). An identity counts as locked when all its entries are locked.
4. Optional: `GET /asset/{key}` for the actions run on one entry.

Managing several accounts? `GET /managed/asset` returns every account's assets in one call.

### 3. Lock (contain) a user account or identity

> Prompt: "Using the Unmanned API guide and vexapi.js, build me a tool that locks a user's account by their email, and
> can unlock it again."

1. `GET /asset` and find every entry whose `asset` matches the email (one person can have several).
2. Show the user what will be locked (the email and each entry's `source`) and **ask them to confirm**.
3. For each entry: `PATCH /asset/{key}/1`, with the entry's `key` URL-encoded. To unlock, use `/0`.
4. `GET /asset` again and confirm every entry now has `status` `1`.

```sh
curl -X PATCH "https://us.unmanned.team/asset/$(jq -rn --arg k "$KEY" '$k|@uri')/1" \
  -H "Authorization: Bearer $VEX_TOKEN"
```

For an account you manage, add the `account` header with its domain.

### 4. Get all recommendations

> Prompt: "Using the Unmanned API guide and vexapi.js, build me a report of every open recommendation, grouped by what
> it's about, with the oldest first."

1. `GET /signal?status=OB`.
2. Group by `asset` (or by `name` to see the same issue across people), oldest `created` first: the ones waiting longest.
3. For each, show `value` (the recommendation in plain words), `asset`, `source` and how long it's been open.
4. Optional: once one is fixed, `PATCH /signal/{id}` with `{"status": "CH"}` to close it, after the user confirms.

Managing several accounts? `GET /managed/signal` and keep the entries with `status` `OB`.
