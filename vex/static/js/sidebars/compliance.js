/* The compliance sidebar: CMMC Level 2 objectives, grouped by family then practice. An objective is met
   once it has an owner and an http(s) evidence link. Objectives owned by OWNER are provided by the SOC;
   the user can override any objective's owner and evidence, or reset it to the default. */
class ComplianceSidebar {
    static FRAMEWORK = 'cmmc';
    static OWNER = 'security@vex.unmanned.team';
    static FAMILIES = {
        AC: 'Access Control', AT: 'Awareness and Training', AU: 'Audit and Accountability',
        CM: 'Configuration Management', IA: 'Identification and Authentication',
        IR: 'Incident Response', MA: 'Maintenance', MP: 'Media Protection',
        PS: 'Personnel Security', PE: 'Physical Protection', RA: 'Risk Assessment',
        CA: 'Security Assessment', SC: 'System and Communications Protection',
        SI: 'System and Information Integrity',
    };

    static url(value) {
        try {
            const url = new URL(value);
            return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
        } catch {
            return '';
        }
    }

    static met(row) {
        return Boolean(row.owner?.trim() && this.url(row.evidence));
    }

    static provided(row) {
        return this.met(row) && row.owner.trim().toLowerCase() === this.OWNER;
    }

    constructor(state) {
        this.api = state.api;

        const find = id => document.getElementById(id);
        this.list = find('compliance-list');
        this.bar = find('compliance-bar');
        this.filter = find('compliance-filter');
        this.score = find('compliance-score');
        this.progress = find('compliance-progress');
        this.total = find('compliance-total');
        this.families = find('compliance-families');
        this.review = find('compliance-review');

        this.listen();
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
        this.list.replaceChildren();
        this.list.setAttribute('aria-busy', 'true');
        this.paintSummary();

        try {
            const rows = await this.api.compliance.get(ComplianceSidebar.FRAMEWORK);
            if (generation !== this.generation) return;

            this.rows = rows;
            const families = Object.entries(Object.groupBy(rows, row => row.family));
            this.list.replaceChildren(...families.map(([code, rows]) => this.family(code, rows)));
            this.tally();
        } catch {
            if (generation !== this.generation) return;
            this.progress.textContent = 'Objectives could not be loaded.';
            const retry = Object.assign(document.createElement('button'), { type: 'button', className: 'compliance-button', textContent: 'Try again' });
            retry.addEventListener('click', () => this.reload());
            this.list.replaceChildren(retry);
        } finally {
            if (generation === this.generation) this.list.removeAttribute('aria-busy');
        }
    }

    // ── templates ──────────────────────────────────────────────────

    family(code, rows) {
        const esc = Workspace.esc;
        const el = document.createElement('details');
        el.className = 'family';
        el.dataset.family = code;
        el.innerHTML = `
            <summary class="family-head">
                <span class="compliance-dot" aria-hidden="true"></span>
                <span class="family-name">${esc(ComplianceSidebar.FAMILIES[code] ?? code)}<small>${esc(code)}</small></span>
                <span class="tally"></span>
                <span class="material-symbols-outlined family-chevron" aria-hidden="true">expand_more</span>
            </summary>
            <div class="practices"></div>`;

        const practices = Object.values(Object.groupBy(rows, row => row.practice_id));
        el.querySelector('.practices').append(...practices.map(rows => this.practice(rows)));
        this.count(el, rows);
        return el;
    }

    practice(rows) {
        const esc = Workspace.esc;
        const [first] = rows;
        const el = document.createElement('section');
        el.className = 'practice';
        el.innerHTML = `
            <header class="practice-head">
                <span class="practice-id">${esc(first.practice_id)}</span>
                <span class="tally"></span>
                <p class="practice-text">${esc(first.requirement_text)}</p>
            </header>
            <ol class="objectives"></ol>`;

        el.querySelector('.objectives').append(...rows.map(row => this.objective(row)));
        this.count(el, rows);
        return el;
    }

    // Each objective manages itself: view, edit (or override), save, cancel and reset
    objective(row) {
        const esc = Workspace.esc;
        const item = document.createElement('li');
        item.className = 'objective';
        item.innerHTML = `
            <span class="compliance-dot" role="img"></span>
            <p class="objective-id">${esc(row.objective_id)}<span class="objective-source"></span></p>
            <p class="objective-text">${esc(row.assessment_objective)}</p>
            <div class="objective-actions">
                <a class="objective-view" target="_blank" rel="noopener noreferrer">View policy</a>
                <button type="button" class="objective-edit"></button>
            </div>
            <form class="objective-form">
                <input type="email" name="owner" placeholder="Owner email" aria-label="Owner email" required autocomplete="off" spellcheck="false">
                <input type="url" name="evidence" placeholder="Policy or evidence link (https://…)" aria-label="Policy or evidence link" pattern="https?://.+" required autocomplete="off" spellcheck="false">
                <div class="objective-buttons">
                    <button type="submit" class="compliance-button is-primary">Save</button>
                    <button type="button" class="compliance-button objective-cancel">Cancel</button>
                    <button type="button" class="objective-reset">Reset to default</button>
                </div>
            </form>
            <p class="objective-message" role="status" hidden></p>`;

        const $ = selector => item.querySelector(selector);
        const form = $('form');
        const inputs = [...form.elements].filter(el => el.name);
        const message = $('.objective-message');
        const generation = this.generation;
        let editing = !ComplianceSidebar.met(row);

        const notify = text => { message.textContent = text; message.hidden = !text; };
        const lock = on => [...form.elements].forEach(el => el.disabled = on);
        const fill = () => inputs.forEach(input => input.value = row[input.name] ?? '');

        const paint = () => {
            const met = ComplianceSidebar.met(row);
            const provided = ComplianceSidebar.provided(row);
            const href = ComplianceSidebar.url(row.evidence);
            const status = provided ? 'Provided for you' : met ? 'Managed by you' : 'Needs attention';

            item.classList.toggle('met', met);
            $('.objective-source').textContent = status;
            $('.compliance-dot').setAttribute('aria-label', status);
            $('.objective-view').hidden = !href;
            if (href) $('.objective-view').href = href;
            $('.objective-edit').textContent = provided ? 'Override' : 'Edit policy';
            $('.objective-actions').hidden = editing || !met;
            $('.objective-cancel').hidden = !met;
            $('.objective-reset').hidden = provided || !(row.owner || row.evidence);
            form.hidden = !editing;
        };

        $('.objective-edit').addEventListener('click', () => {
            editing = true;
            paint();
            inputs[0].focus();
        });

        $('.objective-cancel').addEventListener('click', () => {
            fill();
            editing = false;
            paint();
            notify('');
        });

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const values = Object.fromEntries(inputs.map(input => [input.name, input.value.trim()]));
            if (!form.checkValidity() || !ComplianceSidebar.url(values.evidence)) return notify('Enter an owner email and an http(s) evidence link.');
            if (inputs.every(input => values[input.name] === row[input.name])) return $('.objective-cancel').click();

            lock(true);
            notify('Saving…');
            try {
                await this.api.compliance.put(ComplianceSidebar.FRAMEWORK, row.objective_id, values.owner, values.evidence);
                if (generation !== this.generation) return;
                Object.assign(row, values);
                editing = false;
                paint();
                this.tally();
                notify('Saved');
            } catch {
                notify('Could not save. Try again.');
            } finally {
                lock(false);
            }
        });

        $('.objective-reset').addEventListener('click', async () => {
            if (!confirm('Remove your saved policy for this objective? The default returns where there is one.')) return;
            lock(true);
            notify('Resetting…');
            try {
                await this.api.compliance.remove(ComplianceSidebar.FRAMEWORK, row.objective_id);
                if (generation === this.generation) await this.reload();
            } catch {
                notify('Could not reset. Try again.');
                lock(false);
            }
        });

        fill();
        paint();
        return item;
    }

    // ── tallies ────────────────────────────────────────────────────

    count(host, rows) {
        this.counters.push({ host, rows, tally: host.querySelector('.tally') });
    }

    // Families and practices get complete/untouched classes; the CSS filters hide by them
    tally() {
        const done = rows => rows.filter(row => ComplianceSidebar.met(row)).length;

        for (const { host, rows, tally } of this.counters) {
            const n = done(rows);
            host.classList.toggle('complete', n === rows.length);
            host.classList.toggle('untouched', n === 0);
            tally.textContent = `${n}/${rows.length}`;
        }
        this.paintSummary();
        this.empty();
    }

    paintSummary() {
        const total = this.rows.length;
        const met = this.rows.filter(row => ComplianceSidebar.met(row)).length;
        const provided = this.rows.filter(row => ComplianceSidebar.provided(row)).length;
        const remaining = total - met;
        const pct = total ? Math.floor(met / total * 100) : 0;
        const families = [...this.list.querySelectorAll('.family')];

        this.score.textContent = total ? `${pct}%` : '—';
        this.bar.style.setProperty('--pct', `${pct}%`);
        this.bar.setAttribute('aria-valuenow', String(pct));
        this.total.textContent = total ? `${total.toLocaleString()} objectives` : '';
        this.progress.textContent = total ? `${provided} provided · ${met - provided} managed by you · ${remaining} remaining` : '';
        this.families.textContent = families.length ? `${families.filter(f => f.matches('.complete')).length}/${families.length} complete` : '';
        this.review.hidden = total > 0 && !remaining;
        this.review.disabled = !remaining;
    }

    empty() {
        this.list.querySelector('.compliance-empty')?.remove();
        const { filter } = this.list.dataset;
        if (this.rows.some(row => filter === 'all' || (filter === 'met') === ComplianceSidebar.met(row))) return;

        const el = Object.assign(document.createElement('p'), { className: 'compliance-empty' });
        el.textContent = !this.rows.length ? 'No objectives yet.' : filter === 'open' ? 'Nothing left to document.' : 'No completed objectives yet.';
        this.list.append(el);
    }

    // ── filters ────────────────────────────────────────────────────

    show(tab) {
        if (!tab) return;
        this.filter.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === tab)));
        this.list.dataset.filter = tab.dataset.filter;
        this.empty();
    }

    jump(code) {
        const family = this.list.querySelector(`.family[data-family="${CSS.escape(code)}"]`);
        if (!family) return;
        if (!family.checkVisibility()) this.show(this.filter.querySelector('[data-filter="all"]'));
        family.open = true;
        family.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    }

    listen() {
        this.filter.addEventListener('click', e => this.show(e.target.closest('[data-filter]')));

        this.review.addEventListener('click', () => {
            this.show(this.filter.querySelector('[data-filter="open"]'));
            const family = this.list.querySelector('.family:not(.complete)');
            if (family) this.jump(family.dataset.family);
        });
    }
}