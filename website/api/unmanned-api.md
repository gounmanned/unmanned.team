# API guide

The API behind Unmanned's autonomous security (VEX).
This guide is written to be handed to an AI assistant or a developer, so they can build the exact tool you need. 

**Requires web access.** Before building anything, open the full list of calls in Unmanned's JavaScript client:
https://raw.githubusercontent.com/gounmanned/unmanned.team/master/cdn/js/vexapi.js
If you can't open it, tell the user to turn on web access or attach that file.

Reference these code files to understand how to authenticate and use the API:

- Sample API JavaScript client: https://github.com/gounmanned/unmanned.team/blob/master/cdn/js/vexapi.js
- Sample API JavaScript auth client, used by the above client code: https://github.com/gounmanned/unmanned.team/blob/master/cdn/js/cognito.js

## Sign in (OPTION 1: raw)

Accounts sign in with AWS Cognito.
The client ID is: "2314edi18c3o3t8sroh2u2hucf"
Exchange the user's email and password for an `IdToken`, then send that token on every request. No account yet? Sign up at https://vex.unmanned.team/.

```sh
curl https://cognito-idp.us-east-2.amazonaws.com/ \
  -H "Content-Type: application/x-amz-json-1.1" \
  -H "X-Amz-Target: AWSCognitoIdentityProviderService.InitiateAuth" \
  -d '{"AuthFlow": "USER_PASSWORD_AUTH", "ClientId": <CLIENT_ID>,
       "AuthParameters": {"USERNAME": "you@yourcompany.com", "PASSWORD": "your-password"}}'
```

The response has `AuthenticationResult.IdToken`. It lasts 8 hours (`ExpiresIn: 28800`): cache it and sign in again when it expires or a call returns 401. 
The `AccessToken` and `RefreshToken` aren't needed.

Save it for the examples below:

```sh
export VEX_TOKEN=$(curl -s https://cognito-idp.us-east-2.amazonaws.com/ \
  -H "Content-Type: application/x-amz-json-1.1" \
  -H "X-Amz-Target: AWSCognitoIdentityProviderService.InitiateAuth" \
  -d '{"AuthFlow": "USER_PASSWORD_AUTH", "ClientId": <CLIENT_ID>,
       "AuthParameters": {"USERNAME": "'"$VEX_USER"'", "PASSWORD": "'"$VEX_PASSWORD"'"}}' \
  | jq -r '.AuthenticationResult.IdToken')
```

## Sign in (OPTION 2: javascript)

Before loading the JavaScript files from the CDN (``vexapi.js`` and ``cognito.js``), you can authenticate by setting ``APP.client`` before it is used:

```javascript
class Auth {
    static async init(code) {
        const backend = "us.unmanned.team";
        const client = APP.client;
        const domain = "lock-unmanned.auth.us-east-2.amazoncognito.com";
        const redirect = window.location.origin; 

        Cognito.init(backend, client, domain, redirect);
        return Cognito.exchange(code);
    }
}
```

To log in:

```javascript
Auth.init(Cognito.code()).then(user => // user is the JWT response
```

If creating a web interface, make sure it is served on port 8080.
http://localhost:8080 is an allowed Cognito callback address.

## Calling the API

- Base URL: `https://us.unmanned.team`
- Headers on every request: `Authorization: Bearer <IdToken>` and `Content-Type: application/json`
- Responses are JSON. A 401 means the token expired: sign in again.
- **Managing other accounts:** add an `account` header with the account's domain (for example `account: example.com`) to run any call inside that account. Leave it out to use your personal account. 
- **Every account at once:** the `/managed` routes return data from all the accounts you manage in a single call.

Examples:

```sh
curl https://us.unmanned.team/signal -H "Authorization: Bearer $VEX_TOKEN"
curl https://us.unmanned.team/signal -H "Authorization: Bearer $VEX_TOKEN" -H "account: example.com"
```

Any interface built around the backend should allow the user to:

1. List any accounts they are part of
2. Switch into any of these accounts 

## Signal status codes

Signals are independent events that bubble up from normal event log telemetry.
Signals represent either an emerging security incident or a preventative recommendation.

| Code | Meaning |
|---|---|
| `OR` | Open threat: needs a response |
| `OB` | Open recommendation: a weakness to fix |
| `CV` | Closed automatically by Unmanned |
| `CH` | Closed by a person |
| `CR` | Closed as an accepted risk |

## Workflows

Each workflow has a prompt a user can paste into their AI assistant, the calls it needs and what a good result looks
like. All of them start by signing in (see "Sign in", option 1 or 2).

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

The API accepts calls from any web page (CORS is open). Serve the page at http://localhost:8080 to use sign-in option 2.

1. Sign in with option 1 (an email and password form) or option 2 (Unmanned's sign-in page). Keep the token in memory only.
2. `GET /asset` and show the assets grouped by `asset` (the person or device), with each entry's `source`.
3. When the user picks an entry, `GET /asset/{key}` to show the actions already run on it, newest first, with
   `status` and `value` (the output).
4. To schedule, `PUT /asset/{key}` with `{"name": ..., "id": ...}`: an Action's `name` and numeric `id`. Re-running one
   from step 3 is the simplest case. For a new action, first upload the script as `<id>.sh` or `<id>.ps1` (match the
   asset's `metadata.runtime`): `POST /file/actions?name=<id>.sh` returns an upload `url`; `PUT` the file there.
5. Show what will run and on which asset and **ask the user to confirm** before sending.
6. `GET /asset/{key}` again: the new action appears with `status` `PENDING` until the sensor on that device picks it up.

Actions run on devices with a sensor (endpoint agent) installed.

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
