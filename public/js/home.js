async function loadSummary() {
    const set = (id, value) => { document.getElementById(id).textContent = value ?? '-'; };
    try {
        const [parties, stats, reservations] = await Promise.all([
            api('/api/parties'),
            api(`/api/stats?since=${encodeURIComponent(startOfToday())}`),
            api('/api/reservations'),    
        ]);
        set('stat-waiting', parties.length);
        set('stat-wait', stats.average_wait);
        set('stat-seated', stats.guests_seated);
        set('stat-reservations', reservations.length);
    } catch (err) {
        console.error(err);
    }
}

loadSummary();
