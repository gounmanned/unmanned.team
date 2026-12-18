/**
 * @typedef {Object} Action
 * @property {string} account
 * @property {string} key
 * @property {number} id
 * @property {string} name
 * @property {string} status
 * @property {string} value
 * @property {string} created
 * @property {string} updated
 * @property {Object<string, string>|null} metadata
 * @property {number} ttl
 */

/**
 * @typedef {Object} Asset
 * @property {string} account
 * @property {string} key
 * @property {string} asset
 * @property {string} status
 * @property {string} source
 * @property {string} token
 * @property {string} updated
 * @property {Object<string, string>|null} metadata
 * @property {number} ttl
 */

/**
 * @typedef {Object} Setting
 * @property {string} account
 * @property {string} key
 * @property {string} name
 */

/**
 * @typedef {Object} Signal
 * @property {string} account
 * @property {string} key
 * @property {number} id
 * @property {string} name
 * @property {string} source
 * @property {string} value
 * @property {string} asset
 * @property {string} status
 * @property {string} due
 * @property {string} created
 * @property {string} updated
 * @property {Object<string, string>|null} metadata
 * @property {number} ttl
 * @property {Update[]} [updates]
 */

/**
 * @typedef {Object} Update
 * @property {string} account
 * @property {string} key
 * @property {number} id
 * @property {string} source
 * @property {string} value
 * @property {string} updated
 * @property {number} ttl
 */

/**
 * @typedef {Object} Lease
 * @property {string} account
 * @property {string} key
 * @property {string} id
 * @property {string} source
 * @property {string} created
 * @property {Object<string, string>|null} metadata
 * @property {number} ttl
 */

/**
 * @typedef {Object} AuditEvent
 * @property {string} [timestamp]
 * @property {string} session
 * @property {string} group
 * @property {string} source
 * @property {string} message
 */

/**
 * @typedef {Object} Control
 * @property {string} family
 * @property {string} practice_id
 * @property {string} objective_id
 * @property {string} requirement_text
 * @property {string} assessment_objective
 * @property {string} owner
 * @property {string} evidence
 */

class SignalApi extends Gateway {
    constructor(){
        super();
    }

    /**
     * Dispatch an event for each signal matching a date or status, or all signals if unfiltered.
     * @param {string} param - date=<YYYY-MM-DD> or status=OB|OR|CR|CH|CV.
     * @param {Event} event
     * @returns {Promise<void>}
     */
    async list(param, event = null) {
        const resp = await this.call("GET", `signal?${param}`);

        resp.forEach(signal => {
            event.signal = signal;
            document.dispatchEvent(event);
        });
    }

    /**
     * Get an array of update objects for a provided signal.id.
     * @param {number|string} id
     * @returns {Promise<Update[]>}
     */
    async get(id) {
        return await this.call("GET", `signal/${id}`);
    }

    /**
     * Delete a signal and its associated updates from the system by signal.id.
     * @param {number|string} id
     * @returns {Promise<null>}
     */
    async delete(id) {
        return await this.call("DELETE", `signal/${id}`);
    }

    /**
     * Create a new signal and queue it for processing.
     * @param {{source: string, status: string, value: string, asset: string, metadata?: Object<string, string>}} signal
     * @returns {Promise<Signal>}
     */
    async create(signal) {
        return await this.call("POST", "signal", signal);
    }

    /**
     * Add an update to a signal by id.
     * @param {number|string} id
     * @param {string} blob
     * @returns {Promise<Update>}
     */
    async update(id, blob) {
        return await this.call("POST", `signal/${id}`, {value: blob});
    }

    /**
     * Change the status of a signal by id.
     * @param {number|string} id
     * @param {{status: "OB"|"OR"|"CR"|"CH"|"CV"}} patch
     * @returns {Promise<Signal>}
     */
    async patch(id, patch) {
        return await this.call("PATCH", `signal/${id}`, patch);
    }  
}

class SourceApi extends Gateway {
    constructor(){
        super();
    }

    /**
     * Return an array of connected data source keys in "/account/vendor/id" format.
     * @returns {Promise<string[]>}
     */
    async list() {
        return await this.call("GET", `source`);
    }

    /**
     * Connect a new source by vendor name and JSON-encoded integration credentials.
     * @param {string} name
     * @param {string} blob
     * @returns {Promise<void>}
     */
    async connect(name, blob) {
        await this.call("POST", `source/${name}`, JSON.parse(blob));
    }

    /**
     * Disconnect a source by its account-relative key in "vendor/id" format.
     * @param {string} key
     * @returns {Promise<void>}
     */
    async disconnect(key) {
        await this.call("DELETE", `source/${key}`);
    }
}

class InventoryApi extends Gateway {
    constructor(){
        super();
    }

    /**
     * Return an array of asset objects.
     * @returns {Promise<Asset[]>}
     */
    async list() {
        return await this.call("GET", "asset");
    }

    /**
     * Return an array of actions associated with an asset.
     * @param {string} asset - Asset key.
     * @returns {Promise<Action[]>}
     */
    async get(asset) {
        return await this.call("GET", `asset/${encodeURIComponent(asset)}`);
    }

    /**
     * Return an individual action associated with an asset.
     * @param {string} asset - Asset key.
     * @param {string} action - Action key.
     * @returns {Promise<Action[]>}
     */
    async getAction(asset, action) {
        return await this.call("GET", `asset/${encodeURIComponent(asset)}/${encodeURIComponent(action)}`);
    }

    /**
     * Create a net-new asset object.
     * @param {{asset: string, source: string}} asset
     * @returns {Promise<Asset>}
     */
    async create(asset) {
        return await this.call("POST", "asset", asset);
    }

    /**
     * Change the status of an asset to either 0 (unlocked) or 1 (locked).
     * @param {string} asset - Asset key.
     * @param {0|1|"0"|"1"} status
     * @returns {Promise<null>}
     */
    async update(asset, status) {
        return await this.call("PATCH", `asset/${encodeURIComponent(asset)}/${status}`);
    }

    /**
     * Send an email invitation to install our endpoint agent.
     * @param {{key: string}} asset
     * @returns {Promise<null>}
     */
    async invite(asset) {
        return await this.call("PUT", "asset/invite", asset);
    }

    /**
     * Schedule an action on an asset
     * Important: Upload a file named <id>.sh or <id>.ps1, depending on the asset.metadata.runtime, before scheduling an action
     * @param {string} asset - Asset key.
     * @param {{name: string, id: number}} payload
     * @returns {Promise<null>}
     */
    async run(asset, payload) {
        return await this.call("PUT", `asset/${encodeURIComponent(asset)}`, payload);
    }

    /**
     * Run an immediate pentest or red team action against an asset.
     * @param {string} asset - Asset name to scan.
     * @returns {Promise<Lease>}
     */
    async scan(asset) {
        return await this.call("POST", `asset/${encodeURIComponent(asset)}`, {});
    }

    /**
     * Permanently delete an asset.
     * @param {string} asset - Asset key.
     * @returns {Promise<null>}
     */
    async delete(asset) {
        return await this.call("DELETE", `asset/${encodeURIComponent(asset)}`);
    }
}

class ManagedApi extends Gateway {
    constructor(){
        super();
    }

    /**
     * Dispatch an event for each OB or OR signal across all accounts the caller has access to.
     * @param {Event} event
     * @returns {Promise<void>}
     */
    async signals(event = null) {
        const resp = await this.call("GET", "managed/signal");

        resp?.forEach(signal => {
            event.signal = signal;
            document.dispatchEvent(event);
        });
    }

    /**
     * Dispatch an event for each asset across all accounts the caller has access to.
     * @param {Event} event
     * @returns {Promise<void>}
     */
    async assets(event = null) {
        const resp = await this.call("GET", "managed/asset");

        resp?.forEach(asset => {
            event.asset = asset;
            document.dispatchEvent(event);
        });
    }

    /**
     * Return a list of all accounts the caller has access to.
     * @returns {Promise<string[]>}
     */
    async grants() {
        return await this.call('GET', `managed/grants`);
    }

    /**
     * Grant a user, by email address, access to an account and return the caller's grants.
     * @param {string} account
     * @param {string} user
     * @returns {Promise<string[]>}
     */
    async assign(account, user) {
        return await this.call('POST', `managed/grants/${account}/${user}`);
    }

    /**
     * Remove a user's access to an account and return the caller's grants.
     * @param {string} account
     * @param {string} user
     * @returns {Promise<string[]>}
     */
    async unassign(account, user) {
        return await this.call('DELETE', `managed/grants/${account}/${user}`);
    }
}

class AuditApi extends Gateway {
    constructor(){
        super();
    }

    /**
     * Return an array of the last 250 event log matches for a search string and optional date range.
     * @param {string} [query=""]
     * @param {string} [start] - RFC3339 timestamp, defaults to 30 days ago.
     * @param {string} [end] - RFC3339 timestamp, defaults to now.
     * @returns {Promise<AuditEvent[]>}
     */
    async search(query = "", start = new Date(Date.now() - 30 * 864e5).toISOString(), end = new Date().toISOString()) {
        return this.call("GET", `audit?q=${encodeURIComponent(query)}&start=${start}&end=${end}`);
    }

    /**
     * Return an array of offensive security test sessions, sorted newest first.
     * @returns {Promise<Lease[]>}
     */
    async sessions() {
        return this.call("GET", "audit/session");
    }
}

class SettingsApi extends Gateway {
    constructor(){
        super();
    }

    /**
     * Return an array of all disabled settings.
     * @returns {Promise<Setting[]>}
     */
    async list() {
        return this.call("GET", "settings");
    }

    /**
     * Enable a setting by name.
     * @param {string} name
     * @returns {Promise<null>}
     */
    async enable(name) { 
        return this.call("DELETE", `settings/${name}`);
    }

    /**
     * Disable a setting by name.
     * @param {string} name
     * @returns {Promise<null>}
     */
    async disable(name){ 
        return this.call("POST", `settings/${name}`);
    }
}

class FileApi extends Gateway {
    /**
     * Initialize the file API with an account-relative directory path.
     * @param {string} root
     */
    constructor(root){
        super();
        this.root = root;
    }

    /**
     * Return an array of file keys inside the specified directory path.
     * @returns {Promise<string[]>}
     */
    async list() {
        return await this.call("GET", `file/${this.root}`);
    }

    /**
     * Download a file by name using a presigned download URL.
     * @param {string} name
     * @returns {Promise<ArrayBuffer>}
     */
    async get(name) {
        return await this.download(`file/${this.root}?name=${name}`);
    }

    /**
     * Upload a file for cold storage using a presigned upload URL.
     * @param {File} file
     * @returns {Promise<void>}
     */
    async add(file) {
        await this.upload(`file/${this.root}?name=${file.name}`, file);
    }
}

class ComplianceApi extends Gateway {
    constructor(){
        super();
    }

    /**
     * Return an array of compliance controls with their assigned owners and evidence.
     * @param {string} framework
     * @returns {Promise<Control[]>}
     */
    async get(framework) {
        return this.call("GET", `compliance/${framework}`);
    }

    /**
     * Save a policy to your account with its owner and evidence.
     * @param {string} framework
     * @param {string} id - Objective ID.
     * @param {string} owner
     * @param {string} evidence
     * @returns {Promise<null>}
     */
    async put(framework, id, owner, evidence) {
        return this.call("POST", `compliance/${framework}/${encodeURIComponent(id)}`, { source: owner, value: evidence });
    }

    /**
     * Remove a policy from your account.
     * @param {string} framework
     * @param {string} objectiveID
     * @returns {Promise<null>}
     */
    async remove(framework, objectiveID) {
        return this.call("DELETE", `compliance/${framework}/${encodeURIComponent(objectiveID)}`);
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