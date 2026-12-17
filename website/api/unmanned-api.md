# API guide

The API behind Unmanned's autonomous security (VEX).
This guide is written to be handed to an AI assistant or a developer, so they can build the exact tool you need. 

Reference these code files to understand how to authenticate and use the API:

- Sample API JavaScript client: https://github.com/gounmanned/unmanned.team/blob/master/cdn/js/vexapi.js
- Sample API JavaScript auth client, used by the above client code: https://github.com/gounmanned/unmanned.team/blob/master/cdn/js/cognito.js

## Sign in (OPTION 1: raw)

Accounts sign in with AWS Cognito.
The client ID is: "2314edi18c3o3t8sroh2u2hucf"
Exchange the user's email and password for an `IdToken`, then send that token on every request. 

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
- **Managing other accounts:** add an `account` header with the account's domain (for example `account: example.com`) to run any call inside that account. Leave it out to use your own account. You need permission on that account.
- **Every account at once:** the `/managed` routes return data from all the accounts you manage in a single call.

Examples:

```sh
curl https://us.unmanned.team/signal -H "Authorization: Bearer $VEX_TOKEN"
curl https://us.unmanned.team/signal -H "Authorization: Bearer $VEX_TOKEN" -H "account: example.com"
```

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
like. All of them start by signing in (see "Sign in").

### 1. Get all signals

> Prompt: "Using the Unmanned API guide, build me a script that lists my open signals, threats first, then
> recommendations, newest first in each."

1. `GET /signal?status=OR` for open threats, then `GET /signal?status=OB` for open recommendations.
   (Or `GET /signal` with no filter for everything, including closed signals.)
2. Sort each list by `created`, newest first.
3. For each signal, show `value` (what happened), `asset` (who it's about), `source`, `created` and the status in words.
4. Optional: `GET /signal/{id}` for the updates on any signal the user wants to look into.

Managing several accounts? Use `GET /managed/signal` instead: every open signal across all of them, with `account` on
each one.

### 2. Get all assets and identities

> Prompt: "Using the Unmanned API guide, build me a list of every person and device Unmanned is watching,
> grouped by person, and show which ones are locked."

1. `GET /asset`.
2. Group the results by `asset` (the person, usually an email). Each group is one identity; its entries are that
   person's accounts and devices across sources.
3. For each identity, show the name, its `source` list, when it was last `updated` and whether it's locked (`status` is
   `1`). An identity counts as locked when all its entries are locked.
4. Optional: `GET /asset/{key}` for the actions run on one entry.

Managing several accounts? `GET /managed/asset` returns every account's assets in one call.

### 3. Lock (contain) a user account or identity

> Prompt: "Using the Unmanned API guide, build me a tool that locks a user's account by their email, and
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

> Prompt: "Using the Unmanned API guide, build me a report of every open recommendation, grouped by what
> it's about, with the oldest first."

1. `GET /signal?status=OB`.
2. Group by `asset` (or by `name` to see the same issue across people), oldest `created` first: the ones waiting longest.
3. For each, show `value` (the recommendation in plain words), `asset`, `source` and how long it's been open.
4. Optional: once one is fixed, `PATCH /signal/{id}` with `{"status": "CH"}` to close it, after the user confirms.

Managing several accounts? `GET /managed/signal` and keep the entries with `status` `OB`.
