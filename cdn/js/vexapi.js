class SignalApi extends Gateway {
    constructor(){
        super();
    }

    // Dispatch an event for each signal where param is date=<YYYY-MM> or status=OB|OR|CR|CH|CV
    async list(param, event = null) {
        const resp = await this.call("GET", `signal?${param}`);

        resp.forEach(signal => {
            event.signal = signal;
            document.dispatchEvent(event);
        });
    }
    
    // Get an array of update objects for a provided signal.id
    async get(id) {
        return await this.call("GET", `signal/${id}`);
    }

    // Delete a signal from the system by signal.id
    async delete(id) {
        return await this.call("DELETE", `signal/${id}`);
    }

    // Create a new signal with string values for these keys: {source, status, value, asset}
    async create(signal) {
        return await this.call("POST", "signal", signal);
    }

    // Add an update to a signal by id
    async update(id, blob) {
        return await this.call("POST", `signal/${id}`, {value: blob});
    }

    // Change the status of a signal by id with: {status}. Values can be: OB|OR|CV|CR|CH
    async patch(id, patch) {
        return await this.call("PATCH", `signal/${id}`, patch);
    }  
}

class SourceApi extends Gateway {
    constructor(){
        super();
    }

    // Return an array of connected data source keys in "/account/vendor/id" format
    async list() {
        return await this.call("GET", `source`);
    }
    
    // Connect a new source by vendor name and JSON with credentials for the integration
    async connect(name, blob) {
        await this.call("POST", `source/${name}`, JSON.parse(blob));
    }

    // Disconnect a source by key
    async disconnect(key) {
        await this.call("DELETE", `source/${key}`);
    }
}

class InventoryApi extends Gateway {
    constructor(){
        super();
    }

    // Return an array of asset objects
    async list() {
        return await this.call("GET", "asset");
    }
    
    // Return an array of actions run on an asset
    async get(asset) {
        return await this.call("GET", `asset/${encodeURIComponent(asset)}`);
    }

    // Create a net-new asset object. Required string values for these keys: {name, source}
    async create(asset) {
        return await this.call("POST", "asset", asset);
    }

    // Change the status of an asset to either 0 (unlocked) or 1 (locked)
    async update(asset, status) {
        return await this.call("PATCH", `asset/${encodeURIComponent(asset)}/${status}`);
    }

    // Send an email invitation to install an endpoint agent
    async invite(asset) {
        return await this.call("PUT", "asset/invite", asset);
    }

    // Schedule an action on an asset. Required string values for these keys: {name, asset.token, id}
    async run(asset, payload) {
        return await this.call("PUT", `asset/${encodeURIComponent(asset)}`, payload);
    }

    // Run an immediate pentest or red team action against an asset
    async scan(asset) {
        return await this.call("POST", `asset/${encodeURIComponent(asset)}`, {});
    }

    // Permanently delete an asset
    async delete(asset) {
        return await this.call("DELETE", `asset/${encodeURIComponent(asset)}`);
    }
}

class ManagedApi extends Gateway {
    constructor(){
        super();
    }

    // Dispatch an event for each signal across all accounts the caller has access to
    async signals(event = null) {
        const resp = await this.call("GET", "managed/signal");

        resp?.forEach(signal => {
            event.signal = signal;
            document.dispatchEvent(event);
        });
    }
    
    // Dispatch an event for each asset across all accounts the caller has access to
    async assets(event = null) {
        const resp = await this.call("GET", "managed/asset");

        resp?.forEach(asset => {
            event.asset = asset;
            document.dispatchEvent(event);
        });
    }

    // Return a list of all accounts the caller has access to
    async grants() {
        return await this.call('GET', `managed/grants`);
    }

    // Grant a user, by email address, access to an account
    async assign(account, user) {
        return await this.call('POST', `managed/grants/${account}/${user}`);
    }

    // Remove access from a user, by email address, to an account
    async unassign(account, user) {
        return await this.call('DELETE', `managed/grants/${account}/${user}`);
    }
}

class AuditApi extends Gateway {
    constructor(){
        super();
    }

    // Return an array of the last 250 event log matches for a search string. Start/End date is optional.
    async search(query = "", start = new Date(Date.now() - 30 * 864e5).toISOString(), end = new Date().toISOString()) {
        return this.call("GET", `audit?q=${encodeURIComponent(query)}&start=${start}&end=${end}`);
    }

    // Return an array of offensive security test sessions
    async sessions() {
        return this.call("GET", "audit/session");
    }
}

class SettingsApi extends Gateway {
    constructor(){
        super();
    }

    // Return an array of all disabled settings
    async list() {
        return this.call("GET", "settings");
    }
    
    // Enable a setting by name
    async enable(name) { 
        return this.call("DELETE", `settings/${name}`);
    }
    
    // Disable a setting by name
    async disable(name){ 
        return this.call("POST", `settings/${name}`);
    }
}

class FileApi extends Gateway {
    constructor(root){
        super();
        this.root = root;
    }

    // Return an array of file keys inside a specified directory path (root)
    async list() {
        return await this.call("GET", `file/${this.root}`);
    }

    // Download the file bytes of a file by name
    async get(name) {
        return await this.download(`file/${this.root}?name=${name}`);
    }

    // Upload a file for cold storage
    async add(file) {
        await this.upload(`file/${this.root}?name=${file.name}`, file);
    }
}

class ComplianceApi extends Gateway {
    constructor(){
        super();
    }

    // Return an array of all policies for a given framework
    async get(framework) {
        return this.call("GET", `compliance/${framework}`);
    }
    
    // Save a policy to your account
    async put(framework, id, owner, evidence) {
        return this.call("POST", `compliance/${framework}/${encodeURIComponent(id)}`, { source: owner, value: evidence });
    }

    // Remove a policy from your account
    async remove(framework, id) {
        return this.call("DELETE", `compliance/${framework}/${encodeURIComponent(id)}`);
    }
}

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
