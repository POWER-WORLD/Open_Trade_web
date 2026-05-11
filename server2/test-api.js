const API_BASE = 'http://localhost:3001/api';

async function test() {
  try {
    console.log("1. Signing up user...");
    const email = `test_${Date.now()}@test.com`;
    const phone = `+1${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    const signup = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        account_type: 'buyer',
        full_name: 'Test Buyer',
        email,
        phone,
        password: 'Password123!',
      })
    }).then(r => r.json());

    console.log("Signup raw response payload:", signup);
    if (!signup.success) throw new Error("Signup failed: " + JSON.stringify(signup));

    console.log("1.5. Logging in to get token...");
    const login = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'Password123!' })
    }).then(r => r.json());

    if (!login.success) throw new Error("Login failed: " + JSON.stringify(login));
    let token = login.data?.token || login.data?.accessToken;
    console.log("Login success, token length: " + (token ? token.length : 'none'));

    console.log("2. Adding to cart...");
    const cart = await fetch(`${API_BASE}/buyer/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        item_type: 'product',
        item_id: 'prod_1',
        title: 'Test Product',
        quantity: 2,
        unit_price: 15.5
      })
    }).then(r => r.json());
    if (!cart.success) throw new Error("Add cart failed: " + JSON.stringify(cart));
    console.log("Add cart success!");

    console.log("3. Adding address...");
    const addr = await fetch(`${API_BASE}/buyer/addresses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        full_name: 'John Doe',
        address_line: '123 Fake Street',
        city: 'New York',
        state: 'NY',
        pincode: '10001',
        country: 'USA'
      })
    }).then(r => r.json());
    if (!addr.success) throw new Error("Add address failed: " + JSON.stringify(addr));
    console.log("Add address success!");

    console.log("4. Creating order...");
    const order = await fetch(`${API_BASE}/buyer/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        address_id: addr.data.address.id,
        seller_id: 'SELLER_123',
        payment_method: 'card'
      })
    }).then(r => r.json());
    if (!order.success) throw new Error("Create order failed: " + JSON.stringify(order));
    console.log("Create order success!");

    console.log("5. Creating booking...");
    const book = await fetch(`${API_BASE}/buyer/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        provider_id: 'PROV_1',
        service_id: 'SERV_1',
        booking_date: '2026-05-01',
        time_slot: '10:00 AM',
        price: 99.99
      })
    }).then(r => r.json());
    if (!book.success) throw new Error("Create booking failed: " + JSON.stringify(book));
    console.log("Create booking success!");

    console.log("All APIs tested successfully!");
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

test();
