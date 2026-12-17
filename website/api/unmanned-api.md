# Unmanned API guide

The API behind Unmanned's autonomous security (VEX). This guide is written to be handed to an AI assistant or a developer,
so they can build the exact tool you need. It's the only file you need: signing in, every endpoint with its body, and
the data that comes back.

- This guide: https://unmanned.team/api/unmanned-api.md

Four ready-made workflows are at the end. If you're an AI assistant and the user asked for one of them, jump to
"Workflows" and follow it.

## How to use this guide (for AI assistants)

1. Read "Sign in" and "Calling the API" first: every request needs a token.
2. Use the endpoint table and the data types to build what the user asked for, in any language (curl, Python, Node,
   PowerShell, a web page).
3. Never put a password or token in code you hand back. Read them from environment variables or ask at runtime.
4. Ask the user to confirm before anything that changes their account: locking or unlocking an identity, deleting a
   signal or an asset, disconnecting a source, changing settings.
5. Show results in plain language: what happened, who or what it's about, and what to do next.

## Sign in

Accounts sign in with AWS Cognito. Exchange the user's email and password for an `IdToken`, then send that token on
every request. Use your Unmanned account; to create one, sign up at https://vex.unmanned.team/.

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

### Unmanned's JavaScript client (not needed)

Unmanned's own web app uses a JavaScript client, `vexapi.js` (https://cdn.unmanned.team/js/vexapi.js), with `cognito.js`.
You don't need either: every call they make is in the endpoint table below. They sign in through Unmanned's hosted
sign-in page, which only works on Unmanned's own sites, so a tool built from this guide should sign in as shown in
"Sign in" and call the routes directly.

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

### 1. Get open signals with curl

> Prompt: "Using the Unmanned API guide, give me the curl commands to sign in and list all my open signals."

1. Sign in as shown in "Sign in" and keep the `IdToken` in `VEX_TOKEN`.
2. `GET /signal?status=OR` for open threats and `GET /signal?status=OB` for open recommendations.
3. Pipe through `jq` to show `value`, `asset`, `source` and `created` for each.

```sh
for s in OR OB; do
  curl -s "https://us.unmanned.team/signal?status=$s" -H "Authorization: Bearer $VEX_TOKEN" \
    | jq -r '.[] | [.status, .created, .asset, .value] | @tsv'
done
```

Managing several accounts? `GET /managed/signal` returns every open signal across all of them.

### 2. Schedule an action on an asset

> Prompt: "Using the Unmanned API guide, build me a simple web page where I can pick any asset and schedule an
> action on it."

The API accepts calls from any web page (CORS is open), so a single HTML file opened in a browser works.

1. A sign-in form: email and password, sent to Cognito as in "Sign in". Keep the token in memory only.
2. `GET /asset` and show the assets grouped by `asset` (the person or device), with each entry's `source`.
3. When the user picks an entry, `GET /asset/{key}` to show the actions already run on it, newest first, with
   `status` and `value` (the output).
4. To schedule, `PUT /asset/{key}` with `{"name": ..., "id": ...}`: an Action's `name` and numeric `id`. Re-running one
   from step 3 is the simplest case.
5. Show what will run and on which asset and **ask the user to confirm** before sending.
6. `GET /asset/{key}` again: the new action appears with `status` `PENDING` until the Dot on that device picks it up.

Actions run on devices with a Dot (endpoint agent) installed.

### 3. Watch the audit log

> Prompt: "Using the Unmanned API guide, write me a Python script that checks the audit log every 15 minutes and
> prints anything new."

1. Sign in, and sign in again whenever a call returns 401.
2. Every 15 minutes: `GET /audit?start=<last check>&end=<now>` (RFC 3339 times). Add `q=` to filter by a search term.
3. Print each AuditEvent's `timestamp`, `source` and `message`, oldest first.
4. Remember the newest `timestamp` seen and skip anything at or before it next time, so nothing prints twice.

One call returns at most 250 lines; with a 15-minute window that's rarely a limit.

### 4. Get notified of new signals

> Prompt: "Using the Unmanned API guide, write me a script that checks for new signals every 5 minutes and shows a
> notification on my computer when one comes in."

1. Sign in, and sign in again whenever a call returns 401.
2. Every 5 minutes: `GET /signal?status=OR` and `GET /signal?status=OB`.
3. Keep the `id` of every signal already seen (in a small file, so a restart doesn't repeat them). On the first run,
   record what's there without notifying.
4. For each new signal, show a desktop notification with `value` as the text and `asset` as the title: `osascript`
   on macOS, `notify-send` on Linux, a toast on Windows.

Managing several accounts? Use `GET /managed/signal` and include `account` in the notification.
