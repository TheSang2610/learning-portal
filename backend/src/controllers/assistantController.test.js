const test = require('node:test');
const assert = require('node:assert');

const { getQuota, GUEST_HOURLY_QUOTA, GLOBAL_QUOTA } = require('./assistantController');
const { _resetForTest } = require('../utils/rateLimitStore');

test('nguoi da het luot bam mai khong duoc dot het luot AI cua ca he thong', async () => {
    _resetForTest();
    const spammer = { ip: '1.1.1.1' };
    for (let i = 0; i < GUEST_HOURLY_QUOTA.nguong; i += 1) {
        assert.strictEqual(await getQuota(spammer), null, `cau thu ${i + 1} phai duoc hoi`);
    }
    for (let i = 0; i < GLOBAL_QUOTA.nguong; i += 1) {
        assert.match(await getQuota(spammer), /trong một giờ/);
    }
    assert.strictEqual(await getQuota({ ip: '2.2.2.2' }), null, 'nguoi khac van hoi duoc');
});
