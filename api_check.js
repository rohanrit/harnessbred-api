const BASE_URL = 'http://localhost:3000/api/v1';

async function testEndpoint(name, url, method = 'GET', body = null, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
        const res = await fetch(url, {
            method,
            headers,
            body: body ? JSON.stringify(body) : null
        });
        const data = await res.json();
        console.log(`[${method}] ${name}: ${res.status} ${res.statusText}`);
        if (res.status >= 400 && res.status !== 403) {
            console.error('  Error:', data.message || data);
        }
        return { status: res.status, data };
    } catch (e) {
        console.error(`[${method}] ${name} FAILED:`, e.message);
        return { status: 500 };
    }
}

async function runFullCheck() {
    console.log('--- Starting FULL API & RBAC Verification ---');

    // 1. PUBLIC ROUTES
    console.log('\n[1] Testing Public Access...');
    await testEndpoint('Public Plans', `${BASE_URL}/plans`);
    await testEndpoint('Public Horses', `${BASE_URL}/horses?limit=1`);

    // 2. AUTH: MEMBER FLOW
    console.log('\n[2] Testing Member Auth & RBAC...');
    const memberLogin = await testEndpoint('Member Login', `${BASE_URL}/auth/login`, 'POST', {
        loginKey: 'member_test@example.com',
        password: 'Password123!'
    });
    const memberToken = memberLogin.data?.token;

    if (memberToken) {
        await testEndpoint('Member Profile', `${BASE_URL}/auth/userprofile`, 'GET', null, memberToken);
        await testEndpoint('Member Create Horse (RBAC Restricted)', `${BASE_URL}/horses`, 'POST', { name: 'Test' }, memberToken);
    }

    // 3. AUTH: ADMIN FLOW
    console.log('\n[3] Testing Admin Auth & RBAC...');
    const adminLogin = await testEndpoint('Admin Login', `${BASE_URL}/auth/login`, 'POST', {
        loginKey: 'admin_test@example.com',
        password: 'Password123!'
    });
    const adminToken = adminLogin.data?.token;

    if (adminToken) {
        await testEndpoint('Admin Profile', `${BASE_URL}/auth/userprofile`, 'GET', null, adminToken);
        
        const createRes = await testEndpoint('Admin Create Horse', `${BASE_URL}/horses`, 'POST', {
            name: `VerifyHorse_${Date.now()}`,
            sex: 'Stallion',
            sireId: 1,
            damId: 2
        }, adminToken);

        if (createRes.status === 201) {
            const horseId = createRes.data.horseId || createRes.data.id;
            if (horseId) {
                await testEndpoint('Admin Update Horse', `${BASE_URL}/horses/${horseId}`, 'PUT', { name: 'UpdatedName' }, adminToken);
                await testEndpoint('Admin Delete Horse', `${BASE_URL}/horses/${horseId}`, 'DELETE', null, adminToken);
            }
        }
    }

    console.log('\n--- Verification Complete ---');
}

runFullCheck();
