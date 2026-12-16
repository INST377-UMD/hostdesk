const MINUTES_PER_PARTY = 8;
const LARGE_PARTY_EXTRA = 7;

function estimateWait(partiesAhead, partySize) {
    return (partiesAhead + 1) * MINUTES_PER_PARTY + (partySize > 4 ? LARGE_PARTY_EXTRA : 0);
}

module.exports = { estimateWait };
