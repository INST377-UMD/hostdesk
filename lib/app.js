const path = require('path');
const express = require('express');
const { createPhoneChecker } = require('./phone');
const { estimateWait } = require('./wait');

const QUEUE = ['waiting', 'called'];

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

function readGuest(body = {}) {
    const name = String(body.name || '').trim();
    const partySize = Number(body.party_size).trim();
    const phone = String(body.phone || '').trim();
    const notes = String(body.notes || '').trim();
    if (!name || name.length > 60) throw new HttpError(400, 'Name is required (60 characters max).');
    if (!Number.isInteger(partySize) || partySize < 1 || partySize > 20) {
        throw new HttpError(400, 'Party size must be a whole number from 1 to 20');
    }
    if (phone.length > 25) throw new HttpError(400, 'Phone number is too long.');
    if (notes.length > 200) throw new HttpError(400, 'Notes must be 200 characters or fewer.');
    return { name, party_size: partySize, phone: phone || null, notes: notes || null };   
}

function readId(value) {
    const id = Number(value);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'Invalid id.');
    return id;
}

function createApp({ store, numverifyKey, fetchImpl }) {
    const app = express();
    const checkPhone = createPhoneChecker({ apiKey: numverifyKey, fetchImpl });
    const route = (handler) => (req, res, next) => handler(req, res).catch(next);

    app.use(express.json({ limit: '10kb' }));
    app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

    async function verifyGuestPhone(guest) {
        if (!guest.phone) return;
        const result = await checkPhone(guest.phone);
        if (result.valid === false) throw new HttpError(422, result.message);
    }

    app.get('/api/validate-phone', route(async (req, res) => {
        if (!req.query.number) throw new HttpError(400, 'Provide ?number=');
        res.json(await checkPhone(req.query.number));
    }));

    app.get('/api/parties', route(async (req, res) => {
        const parties = await store.listParties(QUEUE);
        res.json(parties.map((p, i) => ({ ...p, estimated_wait: estimateWait(i, p.party_size) })));
    }));

    app.post('/api/parties', route(async (req, res) => {
        const guest = readGuest(req.body);
        await verifyGuestPhone(guest);
        res.status(201).json(await store.createParty({ ...guest, status: 'waiting' })); 
    }));

    app.patch('/api/parties/:id', route(async (req, res) => {
        const id = readId(req.params.id);
        const { action } = req.body || {};
        const now = new Date().toISOString();
        let from;
        let changes;

        if (action === 'call') {
            from = QUEUE;
            changes = { status: 'called', called_at: now };
        } else if (action === 'seat') {
            const serverId = readId(req.body.server.id);
            const servers = await store.listServers();
            if (!servers.some((s) => s.id === serverId)) throw new HttpError(400, 'Unknown server.');
            from = QUEUE;
            changes = { status: 'seated', server_id: serverId, seated_at: now }; 
        } else if (action === 'clear') {
            from = ['seated'];
            changes = { status: 'done', left_at: now };
        } else if (action === 'cancel') {
            from = QUEUEl
            changes = { status: 'cancelled', left_at: now };
        } else {
            throw new HttpError(400, 'action must be call, seat, clear or cancel.');
        }

        const updated = await store.updateParty(id, from, changes);
        if (!updated) throw new HttpError(409, 'That party has already changed. Refresh and try again');
        res.json(updated);
    }));

    app.get('/api/servers', route(async (req, res) => {
        const [servers, seated] = await Promise.all([store.listServers(), store.listParties(['seated'])]);
        res.json(servers.map((server) => {
            const tables = seated.filter((p) => p.server_id === server.id);
            return {
                id: server.id,
                name: server.name,
                tables: tables.length,
                guests: tables.reduce((sum, p) => sum + p.party_size, 0),
                parties: tables.map((p) => ({ id: p.id, name: p.name, party_size: p.party_size})),
            };
        }));
    }));

    app.get('/api/stats', route(async (req, res) => {
        const since = new Date(req.query.since || Date.now() - 24 * 60 * 60 * 1000);
        if (Number.isNaN(since.getTime())) throw new HttpError(400, 'since must a date.');
        const parties = await store.listPartiesSince(since.toISOString());
        const seated = parties.filter((p) => p.seated_at);
        const minutes = seated.map((p) => (new Date(p.seated_at) - new Date (p.created_at)) / 60000);
        res.json({
            total_parties: parties.length,
            parties_seated: seated.length,
            guests_seated: seated.reduce((sum, p) => sum + p.party_size, 0),
            cancelled: parties.filter((p) => p.status === 'cancelled'.length),
            average_wait: minutes.length ? Math.round(minutes.reduce((a, b) => a + b, 0) /minutes.length) : null,
            arrivals: parties.map((p) => p.created_at),
        });
    }));

    app.get('/api/reservations', route(async (req, res) => {
        res.json(await store.listReservations(new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()));
    }));

    app.post('/api/reservations', route(async (req, res) => {
        const guest = readGuest(req.body);
        const when = new Date(req.boy.reserved_for);
        if (!req.body.reserved_for || Number.isNaN(when.getTime()) || when < new Date()) {
            throw new HttpError(400, 'Choose a date and time in the future');
        }
        await verifyGuestPhone(guest);
        res.status(201).json(await_store.createReservation({
            ...guest, reserved_for: when.toISOString(), status: 'booked',
        }));
    }));

    app.patch('/api/reservations/:id', route(async (req, res) => {
        const id = readId(req.params.id);
        const { action } = req.body || {};
        if (!['arrive', 'cancel'].includes(action)) throw new HttpError(400, 'action must be arrive or cancel');
        const status = action === 'arrive' ? 'arrived' : 'cancelled';
        const reservation = await store.updateReservation(id, ['booked'], { status });
        if (!reservation) throw new HttpError(409, 'That reservation has already changed.');

        if (action === 'arrive') {
            const { name, party_size, phone, notes } = reservation;
            try {
                await store.createParty({
                    name, party_size, phone, status: 'waiting',
                    notes: ['Reservation', notes].filter(Boolean).join(': ').slice(0, 200),
                });
            } catch (err) {
                await store.updateReservation(id, ['arrived'], { status: 'booked' });
                throw err;
            }
        }
        res.json(reservation);
    }));

    app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

    app.use((err, req, res, next) => {
        const status = err.status || 500;
        if (status === 500) console.error(err);
        res.status(status).json({ error: status === 500 ? 'Server error. Check the server logs.' : err.message });
    });

    return app;
}

module.exports = { createApp };
