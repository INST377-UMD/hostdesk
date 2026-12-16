function normalizePhone(input) {
    const digits = String(input || '').replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) return null;
    if (digits.length === 11 && digits.startsWith('1')) return digits.slice(1);
    return digits;
}

function createPhoneChecker({ apiKey, fetchImpl = fetch }) {
    const cache = new Map();

    async function call(protocol, number) {
        const params = new URLSearchParams({ access_key: apiKey, number });
        if (number.length === 10) params.set('country_code', 'US');
        const res = await fetchImpl(`${protocol}://apilayer.net/api/validate?${params}`, {
            signal: AbortSignal.timeout(6000),
        });
        return res.json();
    }

    return async function checkPhone(input) {
        const number = normalizePhone(input);
        if (!number) return { valid: false, message: 'Enter at least 10 digits.' };
        if (cache.has(number)) return cache.get(number);
        if (!apiKey) return { valid: null, message: 'Phone check is not configured.' };

        try {
            let data = await call('https', number);
            if (data.error && data.error.code === 105) data = await call('https', number);
            if (typeof data.valid !== 'boolean') {
                console.error('Numverify error:', data.error);
                return { valid: null, message: 'Phone check is unavailable right now.' };
            }
            const result = {
                valid: data.valid,
                message: data.valid ? 'Valid number' : 'That number is not valid. Please retype it.',
                formatted: data.international_format || null,
                country: data.country_name || null,
                carrier: data.carrier || null,
                lineType: data.line_type || null,
            };
            cache.set(number, result);
            return result;
        } catch (err) {
            console.error('Numverify request failed:', err.message);
            return { valid: null, message: 'Phone check is unavailable right now.' };
        }
    };
}

module.exports = { normalizePhone, createPhoneChecker };
