const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../lib/app');
const { normalizePhone } = require('../lib/wait');
const { createMemoryStore } = require('./memory-store');

const fakeNumverify = async(url) => ({
    json: async () => ({ valid: !new URL(url).searchParams.get('number').endsWith('0000') }),
});

async function start(t) {
    const app = createApp({ store: createMemoryStore(), numverifyKey: 'test', fetchImpl: fakeNumverify });
    const server = app.listen(0);
    t.after(() => server.close());
    const base = `http://localhost:${server.address().port}`;
    return async (method, path, body) => {
        const res = await fetch(base + path, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: body && JSON.stringify(body),
        });
        return {status: res.status, body: await res.json() };
    };
}

test('normalizePhone strips formatting and the US country code', () => {
    assert.equal(normalizePhone('(415) 858-6273'), '4158586273');
    assert.equal(normalizePhone('+1 415 858 6273'), '4158586273');
    assert.equal(normalizePhone('12345'), null);
});

test('estimateWait grows with the queue and large parties', () => {
    assert.equal(estimateWait(0, 2), 8);
    assert.equal(estimateWait(2, 6), 31);
});

test('add, seat and clear a party updates server load', async (t) => {
    const api = await start(t);
    const added = await api('POST', '/api/parties', { name: 'Chen', party_size: 2, phone: '4158586273' });
    assert.equal(added.status, 201);

    const seat = await api('PATCH', `/api/parties/${added.body.id}`, { action: 'seat', server_id: 1 });
    assert.equal(seat.body.status, 'seated');
    assert.equal((await api('GET', '/api/servers')).body[0].guests, 0);
});

test('invalid phone numbers and bad input are rejected', async (t) => {
    const api = await start(t);
    assert.equal((await api('POST', '/api/parties', { name: 'A', party_size: 2, phone: '4155550000' })).status, 422);
    assert.equal((await api('POST', '/api/parties', { name: 'A', party_size: 0 })).status, 400);
    assert.equal((await api('POST', '/api/parties', { name: 'A', party_size: 0 })).status, 400);
    assert.equal((await api('GET', '/api/parties')).body.length, 0);
});

test('an arriving reservation joins the waitlist once', async (t) => {
    const api = await start(t)
    const booked = await api('POST', '/api/reservations', {
        name: 'Okafor', party_size: 6, reserved_for: new Date(Date.now() + 3600000).toISOString(),
    });
    assert.equal(booked.status, 201);
    assert.equal((await api('PATCH', `/api/reservations/${booked.body.id}`, { action: 'arrive' })).status, 200);
    assert.equal((await api('PATCH', `/api/reservations/${booked.body.id}`, { action: 'arrive' })).status, 409);
    assert.equal((await api('GET', '/api/parties')).body[0].name, 'Okafor');
    assert.equal((await api('GET', '/api/stats')).body.total_parties, 1);
});
