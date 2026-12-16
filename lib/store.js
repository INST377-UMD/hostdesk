const { createClient } = require('@supabase/supabase-js');

function createSupabaseStore(url, key) {
    let client;

    const db = () => {
        if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_KEY must be set');
        client ||= createClient(url, key, { auth: { persistSession: false } });
        return client;
    };
    const run = async (query) => {
        const { data, error } = await query;
        if (error) throw new Error(error.message);
        return data;
    };

    return {
        listServers: () => run(db().from('servers').select('*').eq('active', true).order('name')),

        listParties: (statuses) =>
            run(db().from('parties').select('*').in('status', statuses).order('created_at')),

        listPartiesSince: (since) =>
            run(db().from('parties').select('*').gte('created_at', since).order('created_at')),

        createParty: (party) => run(db().from('parties').insert(party).select().single()),

        updateParty: (id, fromStatuses, changes) =>
            run(db().from('parties').update(changes).eq('id', id).in('status', fromStatuses).select().maybeSingle()),

        listReservations: (since) =>
            run(db().from('reservations').select('*').eq('status', 'booked').gte('reserved_for', since).order('reserved_for')),

        createReservation: (reservation) =>
            run(db().from('reservations').insert(reservation).select().single()),

        updateReservation: (id, fromStatuses, changes) =>
            run(db().from('reservations').update(changes).eq('id', id).in('status', fromStatuses).select().maybeSingle()),
    };
}

module.exports = { createSupabaseStore };
