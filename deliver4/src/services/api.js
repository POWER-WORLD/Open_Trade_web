const API_BASE_URL =
  import.meta.env.VITE_OPERATOR_API_BASE_URL || '';

if (!API_BASE_URL) {
  throw new Error('VITE_OPERATOR_API_BASE_URL is not configured.');
}

async function request(path, options = {}) {
  const { method = 'GET', body, token } = options;

  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message = payload?.message || 'Request failed.';
    throw new Error(message);
  }

  return payload;
}

export function loginOperator(payload) {
  return request('/operator/login', {
    method: 'POST',
    body: payload,
    token: null,
  });
}

export function getDeliveryOrders(agentId, page, limit, token) {
  const params = new URLSearchParams({ page, limit });
  return request(`/delivery/orders/${encodeURIComponent(agentId)}?${params.toString()}`, {
    token,
  });
}

export function updateDeliveryStatus(orderId, status, otp, notes, token) {
  return request(`/delivery/order/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    body: { status, otp, notes },
    token,
  });
}

export function getOperatorBookings(operatorId, page, limit, token) {
  const params = new URLSearchParams({ page, limit });
  return request(`/operator/bookings/${encodeURIComponent(operatorId)}?${params.toString()}`, {
    token,
  });
}

export function updateBookingStatus(bookingId, status, otp, notes, token) {
  return request(`/operator/booking/${encodeURIComponent(bookingId)}/status`, {
    method: 'PATCH',
    body: { status, otp, notes },
    token,
  });
}

export function pingLocation(lat, lng, token) {
  return request('/delivery/location', {
    method: 'POST',
    body: { lat, lng },
    token,
  });
}
