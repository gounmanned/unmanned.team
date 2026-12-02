class ComplianceSidebar {
    static FAMILIES = {
        AC: 'Access Control', AT: 'Awareness and Training', AU: 'Audit and Accountability',
        CM: 'Configuration Management', IA: 'Identification and Authentication',
        IR: 'Incident Response', MA: 'Maintenance', MP: 'Media Protection',
        PS: 'Personnel Security', PE: 'Physical Protection', RA: 'Risk Assessment',
        CA: 'Security Assessment', SC: 'System and Communications Protection',
        SI: 'System and Information Integrity',
    };

    static VEX_OWNER = 'security@vex.unmanned.team';

    static provided(row) {
        return this.met(row) && row.owner.trim().toLowerCase() === this.VEX_OWNER;
    }

    static url(value) {
        try {
            const url = new URL(value);
            return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
        } catch { return ''; }
    }

    static met(row) {
        return Boolean(row.owner?.trim() && this.url(row.evidence));
    }

    constructor(state) {
        this.api = state.api;
        this.list = document.getElementById('compliance-list');
        this.strip = document.getElementById('compliance-bar');
        this.filter = document.getElementById('compliance-filter');
        this.progress = document.getElementById('compliance-progress');
        this.headline = document.getElementById('compliance-headline');
        this.total = document.getElementById('compliance-total');
        this.families = document.getElementById('compliance-families');
        this.review = document.getElementById('compliance-review');
        document.getElementById('compliance-avatar').src = Workspace.avatar('vex');
        this.filter.addEventListener('click', e => this.show(e.target.closest('[data-filter]')));
        this.review.addEventListener('click', () => {
            this.show(this.filter.querySelector('[data-filter="open"]'));
            const family = this.list.querySelector('.family:not(.complete)');
            if (family) this.jump(family.dataset.family);
        });
        this.reset();
    }

    reset() {
        this.rows = [];
        this.counters = [];
        this.generation = (this.generation ?? 0) + 1;
    }

    async reload() {
        this.reset();
        const generation = this.generation;
        this.strip.style.setProperty('--pct', '0%');
        this.strip.setAttribute('aria-valuenow', '0');
        this.headline.textContent = 'Your compliance head start';
        this.total.textContent = '';
        this.families.textContent = '—';
        this.review.disabled = true;
        this.review.hidden = false;
        this.progress.textContent = 'Loading your objectives…';
        this.list.replaceChildren();
        this.list.setAttribute('aria-busy', 'true');
        try {
            const rows = await this.api.compliance.get('cmmc');
            if (generation !== this.generation) return;
            if (!Array.isArray(rows)) throw new Error('Invalid compliance response');
            this.rows = rows;
            const families = Object.entries(Object.groupBy(rows, row => row.family));
            this.list.replaceChildren(...families.map(([code, rows]) => this.family(code, rows)));
            this.tally();
        } catch (error) {
            if (generation !== this.generation) return;
            this.progress.textContent = 'Unable to load objectives. Please try again.';
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'ghost';
            retry.textContent = 'Retry';
            retry.onclick = () => this.reload();
            this.list.replaceChildren(retry);
        } finally {
            if (generation === this.generation) this.list.removeAttribute('aria-busy');
        }
    }

    browse() { return this.reload(); }

    family(code, rows) {
        const esc = Workspace.esc;
        const el = document.createElement('details');
        el.className = 'family';
        el.dataset.family = code;
        el.innerHTML = `<summary class="family-head">
            <span class="material-symbols-outlined family-status" aria-hidden="true">pending</span>
            <span class="family-name">${esc(ComplianceSidebar.FAMILIES[code] ?? code)}<small>${esc(code)}</small></span>
            <span class="meter" aria-hidden="true"></span><span class="tally"></span>
            <span class="material-symbols-outlined family-chevron" aria-hidden="true">expand_more</span>
        </summary><div class="practices"></div>`;
        this.counter(el, rows);
        el.querySelector('.practices').append(...Object.values(Object.groupBy(rows, row => row.practice_id)).map(rows => this.practice(rows)));
        return el;
    }

    practice(rows) {
        const esc = Workspace.esc;
        const [first] = rows;
        const el = document.createElement('section');
        el.className = 'practice';
        el.innerHTML = `<header class="practice-head">
            <span class="practice-id">${esc(first.practice_id)}</span>
            <span class="meter" aria-hidden="true"></span><span class="tally"></span>
            <p class="practice-text">${esc(first.requirement_text)}</p>
        </header><ol class="objectives"></ol>`;
        this.counter(el, rows);
        el.querySelector('.objectives').append(...rows.map(row => this.objective(row)));
        return el;
    }

    objective(row) {
        const esc = Workspace.esc;
        const item = document.createElement('li');
        item.className = 'objective';
        item.innerHTML = `<div class="objective-main">
            <span class="material-symbols-outlined objective-status"></span>
            <span class="objective-id">${esc(row.objective_id)} <span class="objective-source"></span></span>
            <span class="objective-text">${esc(row.assessment_objective)}</span>
        </div><div class="objective-actions">
            <a class="policy-view" target="_blank" rel="noopener noreferrer">View policy</a>
            <button type="button" class="policy-edit">Override</button>
        </div><form class="objective-fields">
            <label class="field"><span class="material-symbols-outlined" aria-hidden="true">person</span>
                <input type="email" name="owner" aria-label="Owner email" placeholder="Owner email" required autocomplete="off" spellcheck="false">
            </label>
            <label class="field"><span class="material-symbols-outlined" aria-hidden="true">link</span>
                <input type="url" name="evidence" aria-label="Policy or evidence URL" placeholder="Policy or evidence link" pattern="https?://.+" required autocomplete="off" spellcheck="false">
                <a class="material-symbols-outlined evidence-open" target="_blank" rel="noopener noreferrer" aria-label="Open evidence" title="Open evidence">open_in_new</a>
            </label>
            <button type="button" class="material-symbols-outlined objective-clear" title="Reset saved override" aria-label="Reset saved override">restart_alt</button>
        <button type="submit" class="choice is-primary">Save</button>
            <button type="button" class="choice policy-cancel">Cancel</button>
        </form><span class="objective-message" role="status" hidden></span>`;
        const form = item.querySelector('form');
        const inputs = [...form.querySelectorAll('input')];
        const status = item.querySelector('.objective-status');
        const reset = item.querySelector('.objective-clear');
        const link = item.querySelector('.evidence-open');
        const message = item.querySelector('.objective-message');
        const generation = this.generation;
        let busy = false;
        let editing = !ComplianceSidebar.met(row);
        const actions = item.querySelector('.objective-actions');
        const edit = item.querySelector('.policy-edit');
        const view = item.querySelector('.policy-view');
        const cancel = item.querySelector('.policy-cancel');
        const notify = text => { message.textContent = text; message.hidden = !text; };
        const paint = () => {
            const met = ComplianceSidebar.met(row);
            const provided = ComplianceSidebar.provided(row);
            item.classList.toggle('met', met);
            item.classList.toggle('provided', provided);
            item.querySelector('.objective-source').textContent = provided ? 'Provided by VEX' : met ? 'Managed by you' : 'Needs attention';
            status.textContent = met ? 'check_circle' : 'pending';
            status.title = met ? 'Owner and evidence documented' : 'Needs attention';
            status.setAttribute('aria-label', status.title);
            const href = ComplianceSidebar.url(row.evidence);
            link.hidden = !href;
            if (href) link.href = href; else link.removeAttribute('href');
            reset.hidden = provided || !(row.owner || row.evidence);
            form.hidden = !editing;
            actions.hidden = editing || !met;
            cancel.hidden = !met;
            edit.textContent = provided ? 'Override' : 'Edit policy';
            if (href) view.href = href; else view.removeAttribute('href');
        };
        const fill = () => inputs.forEach(input => input.value = row[input.name] ?? '');
        const lock = value => { busy = value; [...form.querySelectorAll("input, button")].forEach(el => el.disabled = value); };
        const save = async () => {
            if (busy) return;
            const values = Object.fromEntries(inputs.map(input => [input.name, input.value.trim()]));
            if (inputs.some(input => !input.checkValidity()) || !ComplianceSidebar.url(values.evidence)) {
                notify('Enter a valid owner email and HTTP(S) evidence link to save.');
                return;
            }
            if (inputs.every(input => values[input.name] === row[input.name])) { editing = false; paint(); notify(''); return; }
            lock(true);
            notify('Saving…');
            try {
                await this.api.compliance.put('cmmc', row.objective_id, values.owner, values.evidence);
                if (generation !== this.generation) return;
                Object.assign(row, values);
                editing = false;
                paint();
                this.tally();
                notify('Saved');
            } catch { notify('Could not save. Please try again.'); }
            finally { lock(false); }
        };
        edit.addEventListener('click', () => { editing = true; paint(); inputs[0].focus(); });
        cancel.addEventListener('click', () => { fill(); editing = false; paint(); notify(''); });
        form.addEventListener('submit', e => { e.preventDefault(); save(); });
        inputs.forEach(input => input.addEventListener('keydown', e => {
            if (e.key === 'Enter') { e.preventDefault(); save(); }
        }));
        reset.addEventListener('click', async () => {
            if (busy || !confirm('Remove the saved policy override? VEX defaults will return where available.')) return;
            lock(true);
            notify('Resetting…');
            try {
                await this.api.compliance.remove('cmmc', row.objective_id);
                if (generation === this.generation) await this.reload();
            } catch { notify('Could not reset. Please try again.'); }
            finally { lock(false); }
        });
        fill();
        paint();
        return item;
    }

    counter(host, rows) {
        this.counters.push({ host, rows, tally: host.querySelector('.tally') });
    }

    tally() {
        const count = rows => rows.filter(row => ComplianceSidebar.met(row)).length;
        this.counters.forEach(({ host, rows, tally }) => {
            const done = count(rows);
            host.style.setProperty('--pct', `${done / rows.length * 100}%`);
            host.classList.toggle('complete', done === rows.length);
            host.classList.toggle('untouched', done === 0);
            if (tally) tally.textContent = `${done}/${rows.length}`;
            const icon = host.querySelector('.family-status');
            if (icon) icon.textContent = done === rows.length ? 'check_circle' : 'pending';
        });
        const total = this.rows.length;
        const done = count(this.rows);
        const remaining = total - done;
        const families = [...this.list.querySelectorAll('.family')];
        const pct = total ? Math.floor(done / total * 100) : 0;
        const provided = this.rows.filter(row => ComplianceSidebar.provided(row)).length;
        this.headline.textContent = !total ? 'No objectives available yet' : `${pct}% of your objectives documented`;
        this.total.textContent = `${total} assessment objectives`;
        this.families.textContent = `${families.filter(f => f.matches('.complete')).length}/${families.length}`;
        this.strip.style.setProperty('--pct', `${pct}%`);
        this.strip.setAttribute('aria-valuenow', String(pct));
        this.progress.textContent = `${provided} provided by VEX · ${done - provided} managed by you · ${remaining} remaining`;
        this.review.disabled = !remaining;
        this.review.hidden = total > 0 && !remaining;
        this.empty();
    }

    empty() {
        this.list.querySelector('.compliance-empty')?.remove();
        const filter = this.list.dataset.filter;
        const visible = this.rows.some(row => filter === 'all' || (filter === 'met') === ComplianceSidebar.met(row));
        if (visible) return;
        const el = document.createElement('p');
        el.className = 'compliance-empty';
        el.textContent = !this.rows.length ? 'No objectives available.' : filter === 'open' ? 'No remaining documentation gaps.' : 'No completed objectives yet.';
        this.list.append(el);
    }

    show(tab) {
        if (!tab) return;
        this.filter.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === tab)));
        this.list.dataset.filter = tab.dataset.filter;
        this.empty();
    }

    jump(code) {
        const family = [...this.list.querySelectorAll('.family')].find(el => el.dataset.family === code);
        if (!family) return;
        if (getComputedStyle(family).display === 'none') this.show(this.filter.querySelector('[data-filter="all"]'));
        family.open = true;
        family.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    }
}
