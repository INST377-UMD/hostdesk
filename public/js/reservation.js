const form = document.getElementById('reservation-form');
const list = document.getElementById('reservations');

async function act(id, action, message) {
    try {
        await api(`/api/reservations/${id}`, 'PATCH', { action });
        toast(message);
    } catch (err) {
        showError(err);
    }
    await load();
}

async function load() {
    try{
        const reservations = await api ('/api/reservations');
        const rows = reservations.map((r) => {
            const row = el('li');
            const info = el('div', 'info');
            const when = new Date(r.reserved_for).toLocaleString([], {weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
            info.append(
                el('strong', '', `${r.name} · party of ${r.party_size}`),
                el('span', 'detail', [when, r.phone, r.notes].filter(Boolean).join(' · ')),
            );
            row.append(
                info,
                button('Arrived', () => act(r.id, 'arrive', `${r.name} added to the waiting list`)),
                button('Cancel', async () => {
                    if (await confirmAction(`Cancel the reservation for ${r.name}?`)) act(r.id, 'cancel', 'Reservation cancelled');
                }, true),
            );
            return row
        });
        list.replaceChildren(...act(rows.length ? rows : [el('li', 'empty', 'No upcoming reservations.')]));
    } catch (err) {
        list.replaceChildren(el('li', 'empty', `Could not load reserations: ${err.message}`));
    }
}

watchPhone(form);

onSubmit(form, async (values) => {
    await api('/api/reservations', 'POST', {...values, reserved_for: new Date(values.reserved_for).toISOString() });
    form.reset();
    toast('Reservation booked');
    await(load);
});

load();
