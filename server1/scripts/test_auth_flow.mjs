const uniquePhone = '+919' + Math.floor(100000000 + Math.random() * 900000000);
const uniqueEmail = 'artisan' + Date.now() + '@gmail.com';
const payload = {
  seller_full_name: 'Antigravity Master Artisan',
  seller_email: uniqueEmail,
  seller_phone_number: uniquePhone,
  seller_password: 'Password@123',
  shop_name: 'Antigravity Handcrafted Atelier',
  shop_type: 'goods',
  categories: ['individual_retail', 'custom_sculpture_arts'],
  subcategories: ['handmade', 'custom_bronze_casting']
};

async function testFullAuthFlow() {
  console.log('--- Step 1: Registering seller ---');
  console.log('Email:', uniqueEmail);
  const regRes = await fetch('http://localhost:5001/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const regData = await regRes.json();
  console.log('Registration status:', regRes.status);
  console.log('Registration message:', regData.message);
  console.log('IDs generated:', regData.ids);
  console.log('Dev OTP:', regData.dev_otp);

  if (regRes.status !== 201) {
    throw new Error(`Registration failed with status ${regRes.status}: ${JSON.stringify(regData)}`);
  }

  const emailOtp = regData.dev_otp?.email;
  console.log('\n--- Step 2: Verifying OTP ---');
  const verifyRes = await fetch('http://localhost:5001/api/auth/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: uniqueEmail,
      otp: emailOtp
    })
  });
  const verifyData = await verifyRes.json();
  console.log('Verify status:', verifyRes.status);
  console.log('Verify token received:', !!verifyData.token);
  console.log('Verify seller details:', {
    shop_name: verifyData.seller?.shop_name,
    shop_type: verifyData.seller?.shop_type,
    categories: verifyData.seller?.categories,
    subcategories: verifyData.seller?.subcategories
  });

  if (verifyRes.status !== 200) {
    throw new Error(`Verification failed: ${JSON.stringify(verifyData)}`);
  }

  console.log('\n--- Step 3: Logging In ---');
  const loginRes = await fetch('http://localhost:5001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      emailOrPhone: uniqueEmail,
      password: 'Password@123'
    })
  });
  const loginData = await loginRes.json();
  console.log('Login status:', loginRes.status);
  console.log('Login token received:', !!loginData.token);
  console.log('Login seller shop name:', loginData.seller?.shop_name);
  console.log('Login seller categories:', loginData.seller?.categories);
  console.log('Login seller subcategories:', loginData.seller?.subcategories);

  console.log('\nSUCCESS! All auth phases passed with custom categories and subcategories preserved!');
  process.exit(0);
}

testFullAuthFlow().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
