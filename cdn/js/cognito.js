class Cognito {

    static backend;
    static client_id;
    static domain;
    static redirect;
    static session;

    static init(backend, client, domain, redirect) {
        Cognito.backend = backend;
        Cognito.client_id = client;
        Cognito.domain = domain;
        Cognito.redirect = redirect;
        Cognito.session = sessionStorage.getItem('id_token');
    }

    static async login() {
        const verifier = `${crypto.randomUUID()}${crypto.randomUUID()}`;
        const state = crypto.randomUUID();
        sessionStorage.setItem('verifier', verifier);
        sessionStorage.setItem('state', state);

        const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
        const challenge = new Uint8Array(hash).toBase64({ alphabet: 'base64url', omitPadding: true });
        const hostedUI = `https://${Cognito.domain}/login?client_id=${Cognito.client_id}&response_type=code&scope=email+openid+profile&redirect_uri=${encodeURIComponent(Cognito.redirect)}&state=${state}&code_challenge=${challenge}&code_challenge_method=S256`;

        window.location.replace(hostedUI);
        throw new Error('Redirecting - stop execution');
    }

    static code() {
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        if (!code) return null;

        const state = url.searchParams.get('state');

        url.searchParams.delete('code');
        url.searchParams.delete('state');
        window.history.replaceState({}, document.title, url);

        return state && state === sessionStorage.getItem('state') ? code : null;
    }

    static claims() {
        try {
            return JSON.parse(new TextDecoder().decode(
                Uint8Array.fromBase64(Cognito.session.split('.')[1], { alphabet: 'base64url' })
            ));
        } catch {
            return null;
        }
    }

    static async exchange(code = null) {
        if (!code) {
            const claims = Cognito.claims();
            if (claims?.exp > Date.now() / 1000 + 60) return claims;
        }

        const refresh_token = sessionStorage.getItem('refresh_token');
        if (!code && !refresh_token) return Cognito.login();

        const response = await fetch(`https://${Cognito.domain}/oauth2/token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                client_id: Cognito.client_id,
                ...(code ? {
                    grant_type: 'authorization_code',
                    redirect_uri: Cognito.redirect,
                    code,
                    code_verifier: sessionStorage.getItem('verifier')
                } : {
                    grant_type: 'refresh_token',
                    refresh_token
                })
            })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));

            if (error.error === 'invalid_grant') {
                sessionStorage.removeItem('id_token');
                sessionStorage.removeItem('refresh_token');
                Cognito.session = null;
                return Cognito.login();
            }

            throw new Error(`Token exchange failed: ${response.status}`);
        }

        const tokens = await response.json();
        Cognito.session = tokens.id_token;
        sessionStorage.setItem('id_token', tokens.id_token);

        if (tokens.refresh_token) {
            sessionStorage.setItem('refresh_token', tokens.refresh_token);
        }

        if (code) {
            sessionStorage.removeItem('verifier');
            sessionStorage.removeItem('state');
        }

        return Cognito.claims();
    }
}

class Gateway {

    constructor(headers = {}) {
        this.headers = headers;
    }

    set(name, value) {
        if (value == undefined) {
            delete this.headers[name];
        } else {
            this.headers[name] = value;
        }
    }

    async call(method, route, body = null) {
        try {
            await Cognito.exchange();

            const url = `https://${Cognito.backend}/${route}`;

            const options = {
                method: method,
                headers: {
                    ...this.headers,
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${Cognito.session}`,
                }
            };

            if (body) {
                options.body = JSON.stringify(body);
            }

            const response = await fetch(url, options);
            return response.ok ? response.json() : null;

        } catch (error) {
            return null;
        }
    }

    async upload(route, file) {
        const redirect = await this.call('POST', route);
        if (!redirect) return null;

        const response = await fetch(redirect.url, {
            method: 'PUT',
            body: file,
            headers: { 'Content-Type': file.type }
        });

        if (!response.ok) {
            console.error('file upload failed:', response.status);
            return null;
        }
    }

    async download(route) {
        const redirect = await this.call('GET', route);
        if (!redirect) return null;

        const response = await fetch(redirect.url, {
            method: 'GET'
        });

        if (!response.ok) {
            console.error('file download failed:', response.status);
            return null;
        }

        return response.text();
    }
}