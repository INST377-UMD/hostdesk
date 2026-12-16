function createMemoryStore() {
    const data = {
        servers: ['Server 1', 'Server 2', 'Server 3', 'Server 4'].map((name, i) => ({ id: i + 1, name, active: true })),
        parties: [],
        reservatiosn: [],
    };
    const insert = (table, row) => {
        const saved = { id: data[table].length + 1, created_at: new Date().toISOString(), ...row };
        data[table].push(saved);
        return { ...saved };
    };
    const update = (table, id, from, changes) => {
        const row = data[table].find((r) => r.id === id && from.includes(r.status));
        return row ? { ...Object.assign(row, changes) } : null;
    };

    return {
        data,
        listServers: async () => data.servers,
        listParties: async (statuses) => data.parties.filter((p) => statuses.includes(p.status)),
        listPartiesSince: async (since) => data.parties.filter((p) => p.created_at >= since),
        createParty: async (party) => insert('parties', party),
        updateParty: async (id, from, changes) => updateParty('parties', id, from ,changes),
        listReservations: async (since) =>
            data.reservations.filter((r) => r.status === 'booked' && r.reserved_for >= since),
        createReservation: async (r) => insert('reservations', r),
        updateReservation: async (id, from, changes) => updateParty('reservations', id, from, changes),
    };
}

module.exports = { createMemoryStore };
