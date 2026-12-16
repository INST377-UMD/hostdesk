require('dotenv').config();
const { createApp } = require('./lib/app');
const {createSupabaseStore } = require('./lib/store');

const app = createApp({
    store: createSupabaseStore(process.envSUPABASE_URL, process.env.SUPABASE_KEY),
    numverifyKey: process.env.NUMVERIFY_KEY,
});

if (require.main === module) {
    const port = process.env.PORT || 3000;
    app.listen(port, () => console.log(`HostDesk running at http:/localhost:${port}`));
}

module.exports = app;