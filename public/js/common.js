async function api(path, method = 'GET', body) {
    const res = await fetch(path, {
        method,
        headers: body ?  { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
}

function el(tag, classname, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function button(label, onClick, secondary) {
    const node = el('button', `button small${secondary ? ' secondary' : ''}`, label);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
}

function showError(err) {
    if (window.Swal) Swal.fire({ icon: 'error', titleText: err.message });
}

function toast(message) {
    Swal.fire({ toast: true, position: 'top-end', icon: 'success', titleText: message, timer: 2000, showConfirmButton: false });
}

async function confirmAction(question) {
    const result = await Swal.fire({ titleText: question, icon: 'question', showCancelButton: true, confirmButtonText: 'Yes' });
    return result.isConfirmed;
}

function startOfToday() {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date.toISOString();
}

function watchPhone(form) {
    const input = form.elements.phone;
    const status = form.querySelector('[data-phone-status]');
    const show = (message, type) => {
        status.textContent = message;
        status.className = `hint ${type || ''}`;
    }
    input.addEventListener('input', () => show(''));
    input.addEventListener('change', async () => {
        const number = input.value.trim();
        if (!number) return show('');
        show('Checking...');
        try {
            const result = await api(`/api/validate-phone?number=${encodeURIComponent(number)}`);
            if (input.value.trim() !== number) return;
            const type = result.valid === true ? 'ok' : result.valid === false ? 'bad' : '';
            const extra = [result.lineType, result.carrier].filter(Boolean).join(', ');
            show(result.valid && extra ? `✓ ${result.message} (${extra})` : result.message, type);
        } catch (err) {
            show(err.message, 'bad');
        }
    });
    form.addEventListener('reset', () => show(''));
}

function onSubmit(form, handler) {
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const submit = form.querySelector('button:not([type="button"])');
        submit.disabled = true;
        try {
            await handler(Object.fromEntries(new FormData(form)));
        } catch (err) {
            showError(err);
        } finally {
            submit.disabled = false;
        }
    });
}

const hour = new Date().getHours();
document.getElementById('shift').textContent = `Shift: ${hour < 11? 'Breakfast' : hour < 16 ? 'Lunch': 'Dinner'}`;
