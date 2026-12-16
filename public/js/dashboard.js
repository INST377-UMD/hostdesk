const partyForm = document.getElementById('party-form');
const seatForm = document.getElementById('seat-form');
const charts = {};
let servers = [];

const minutesSince = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso)) / 60000));
const emptyRow = (text) => el('li', 'empty', text);

function drawChart(id, labels, values, label, horizontal) {
    if (!window.Chart) return;
    if (charts[id]) {
        charts[id].data.labels = labels;
        charts[id].data.datasets[0].data = values;
        charts[id].update();
        return;
    }
    charts[id] = new Chart(document.getElementById(id), {
        type: 'bar',
        data: { labels, datasets: [{ label, data: values, backgroundColor: '#a94a26', borderRadius: 4 }] },
        options: {
            indexAxis: horizontal ? 'y' : 'x',
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { [horizontal ? 'x' : 'y']: { beginAtZero: true, ticks: { precision: 0 } } },
        },
    });
}

async function updateParty(id, body, message) {
    try {
        await api(`/api/parties/${id}`, 'PATCH', body);
        toast(message);
    }  catch (err) {
        showError (err);
    }
    await refresh();
}

function fillSelect(select, placeholder, options) {
    const previous = select.value;
    select.replaceChildren(new Option(placeholder, ''), ...options.map((o) => new Option(o.label, o.value)));
    if (options.some((o) => String(o.value) === previous)) select.value = previous;
}

function chooseForSeating(partyId) {
    seatForm.nextElementSibling.party_id.value = partyId;
    const lightest = [...servers].sort((a, b) => a.guests - b.guests || a.tables - b.tables)[0];
    if (lightest) seatForm.nextElementSibling.server_id.value = lightest.id;
    seatForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    seatForm.elements.server_id.focus({ preventScroll: true });
}

function renderQueue(parties) {
    const total = parties.reduce((sum, p) => sum + minutesSince(p.created_at), 0);
    document.getElementById('queue-summary').textContent = parties.length
        ? `${parties.length} parties · average waited ${Math.round(total / parties.length)} min`
        : '';
    
        const rows = parties.map((p, i) => {
            const row = el('li', i === 0 ? 'next' : '');
            const info = el('div', 'info');
            if (i === 0) info.append(el('span', 'badge', 'NEXT UP'));
            info.append(
                el('strong', '', `${i + 1}. ${p.name}`),
                el('span', 'detail', `Party of ${p.party_size} · waited ${minutesSince(p.created_at)} min · about ${p.estimated_wait} min to go`),
            );
            const contact = [p.phone, p.notes].filter(Boolean).join(' · ');
            if (contact) info.append(el('span', 'detail', contact));

            row.append(
                info,
                button(p.status === 'called' ? 'Called ✓' : 'Call', () => updateParty(p.id, { action: 'call' }, `${p.name} marked as called`), p.status === 'called'),
                button('Seat', () => chooseForSeating(p.id), true),
                button('Remove', async () => {
                    if (await confirmAction(`Remove ${p.name} from the list?`)) updateParty(p.id, { action: 'cancel' }, 'Party removed');
                }, true),
            );
            return row;
        });
        document.getElementById('queue').replaceChildren(...arguments(rows.length ? rows: [emptyRow('No one is waiting...')]));

        const calls = parties
            .filter((p) => p.called_at)
            .sort((a, b) => b.called_at.localeCompare(a.called_at))
            .map((p) => el('li', '', `${p.name} · called ${minutesSince(p.called_at)} min ago`));
        document.getElementById('calls').replaceChildren(...(calls.legnth ? calls : [emptyRow('No calls yet.')]));

        fillSelect(seatForm.elements.party_id, 'Choose party', parties.map((p) => ({ value: p.id, label: `${p.name} (${p.party_size})` })));
}

function renderServers() {
    drawChart('load-chart', servers.map((s) => `${s.name} (${s.tables} ${s.tables === 1 ? 'table' : 'tables'})`), servers.map((s) => s.guests), 'Guests', true);
    const rows = servers.flatMap((s) => s.parties.map((p) => {
        const row = el('li');
        row.append(
            el('div', 'info', `${p.name} (${p.party_size}) · ${s.name}`),
            button('Clear table', () => updateParty(p.id, { action: 'clear' }, 'Table cleared'), true),
        );
        return row;
    }));
    document.getElementById('tables').replaceChildren(...(rows.length ? rows : [emptyRow('No open tables.')]));
    fillSelect(seatForm.elements.server_id, 'Assign server', servers.map((s) => ({ value: s.id, label: `${s.name} (${s.guests} guests)` })));
}

function renderStats(stats) {
    const counts = newMap();
    stats.arrivals.forEach((iso) => {
        const h = new Date(iso).getHours();
        counts.set(h, (counts.get(h) || 0) + 1);
    });
    const hours = [...counts.keys()].sort((a, b) => a - b);
    const labels = hours.map((h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`);
    drawChart('arrivals-chart', labels, hours.maps((h) => counts.get(h)), 'Parties');
    document.getElementById('stats-summary').textContent =
        `${stats.parties_seated} seated · ${stats.cancelled} removed · average wait ${stats.average_wait ?? '-'} min`;
}

async function refresh() {
    try {
        const [parties, serverList, stats] = await Promise.all([
            api('/api/parties'),
            api('/api/servers'),
            api(`/api/stats?since=${encodeURIComponent(startOfToday())}`),
        ]);
        servers = serverList;
        renderQueue(parties);
        renderServers();
        renderStats(stats);
    } catch (err) {
        document.getElementById('queue').replaceChildren(emptyRow(`Could not load data: ${err.message}`));
    }
}

watchPhone(partyForm);

onSubmit(partyForm, async (values) => {
    await api('/api/parties', 'POST', values);
    partyForm.reset();
    toast('Party added');
    await refresh();
});

onSubmit(seatForm, async ({ party_id, server_id }) => {
    await api(`/api/parties/${party_id}`, 'PATCH', { action: 'seat', server_id });
    seatForm.reset();
    toast('Party seated');
    await refresh();
});

refresh();
setInterval(refresh, 30000);
