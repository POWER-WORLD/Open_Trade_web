const baseUrl = 'http://localhost:5001';

const callApi = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const text = await response.text();
  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    const message = data?.message || `HTTP ${response.status}`;
    throw new Error(`${path} failed: ${message}`);
  }

  return data;
};

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const run = async () => {
  const random = randomInt(10000, 99999);
  const email = `productflow${random}@example.com`;
  const phone = `98${randomInt(10000000, 99999999)}`;

  const registerPayload = {
    fullName: 'Product Flow Tester',
    email,
    phone,
    password: 'Aa1!aaaa',
    spaceName: `Flow Space ${random}`,
    spaceType: 'goods',
    categories: ['individual_retail'],
    subcategories: ['electronics', 'supermarket', 'software']
  };

  const register = await callApi('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(registerPayload)
  });

  const otp = register?.otp?.email?.otpPreview;
  if (!otp) {
    throw new Error('OTP preview not returned from register response');
  }

  const verify = await callApi('/api/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp })
  });

  const token = verify?.token;
  if (!token) {
    throw new Error('Token not returned from verify-otp response');
  }

  const authHeaders = { Authorization: `Bearer ${token}` };

  const payloads = [
    {
      productName: 'Pro Earbuds X',
      description: 'Wireless earbuds with ANC and fast charging',
      price: 2499,
      category: 'individual_retail',
      subcategory: 'electronics',
      images: ['https://img.example.com/earbuds.jpg'],
      status: 'active',
      attributes: { brand: 'SoundMax', warrantyMonths: 12, stock: 120, connectivity: 'bluetooth' }
    },
    {
      productName: 'Daily Fresh Grocery Pack',
      description: 'Mixed grocery essentials bundle for monthly usage',
      price: 1199,
      category: 'individual_retail',
      subcategory: 'supermarket',
      images: ['https://img.example.com/grocery-pack.jpg'],
      status: 'active',
      attributes: { brand: 'FreshCart', unit: 'pack', stock: 80, expiryManaged: true }
    },
    {
      productName: 'Invoice Pro SaaS License',
      description: 'Cloud invoicing and GST reports software license',
      price: 3999,
      category: 'digital_product',
      subcategory: 'software',
      images: ['https://img.example.com/invoice-pro.jpg'],
      status: 'active',
      attributes: { licenseType: 'annual', seats: 5, deliveryMode: 'digital' }
    }
  ];

  const created = [];

  for (const payload of payloads) {
    const createdResponse = await callApi('/api/products', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(payload)
    });
    created.push(createdResponse.product);
  }

  const getAll = await callApi('/api/products', {
    method: 'GET',
    headers: authHeaders
  });

  const getByCategory = await callApi('/api/products?category=individual_retail', {
    method: 'GET',
    headers: authHeaders
  });

  const updatePayload = {
    productName: 'Pro Earbuds X2',
    description: 'Updated model with stronger ANC',
    price: 2699,
    category: 'individual_retail',
    subcategory: 'electronics',
    images: ['https://img.example.com/earbuds-x2.jpg'],
    attributes: { brand: 'SoundMax', warrantyMonths: 18, stock: 140, connectivity: 'bluetooth_5_3' }
  };

  const updated = await callApi(`/api/products/${created[0]._id}`, {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify(updatePayload)
  });

  const statusUpdated = await callApi(`/api/products/${created[1]._id}/status`, {
    method: 'PATCH',
    headers: authHeaders,
    body: JSON.stringify({ status: 'inactive' })
  });

  const deleted = await callApi(`/api/products/${created[2]._id}`, {
    method: 'DELETE',
    headers: authHeaders
  });

  const getFinal = await callApi('/api/products', {
    method: 'GET',
    headers: authHeaders
  });

  const getInactive = await callApi('/api/products?status=inactive', {
    method: 'GET',
    headers: authHeaders
  });

  const summary = {
    auth: {
      email,
      phone,
      tokenIssued: Boolean(token)
    },
    createdProductIds: created.map((item) => item._id),
    totals: {
      afterCreate: getAll.total,
      categoryIndividualRetail: getByCategory.total,
      afterDelete: getFinal.total,
      inactiveCount: getInactive.total
    },
    updateCheck: {
      id: updated.product._id,
      productName: updated.product.productName,
      price: updated.product.price
    },
    statusCheck: {
      id: statusUpdated.product._id,
      status: statusUpdated.product.status
    },
    deleteCheck: deleted.message
  };

  console.log(JSON.stringify(summary, null, 2));
};

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
