import { apiRequest } from './apiClient';

const buildQueryString = (searchParams: Record<string, any> = {}) => {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (value === undefined || value === null) return;

    const normalized = String(value).trim();
    if (!normalized) return;

    params.set(key, normalized);
  });

  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
};

// ==========================================
// SHIPPING SETTINGS
// ==========================================
export const getShippingSettings = async ({ token }: { token: string }) => {
  return apiRequest('/api/shipping/settings', {
    method: 'GET',
    token
  });
};

export const updateShippingSettings = async ({ token, payload }: { token: string; payload: any }) => {
  return apiRequest('/api/shipping/settings', {
    method: 'PUT',
    token,
    body: payload
  });
};

// ==========================================
// DELIVERY PARTNERS
// ==========================================
export const getDeliveryPartners = async ({ token }: { token: string }) => {
  return apiRequest('/api/shipping/partners', {
    method: 'GET',
    token
  });
};

export const updateDeliveryPartner = async ({ token, partner_id, payload }: { token: string; partner_id: string; payload: any }) => {
  return apiRequest(`/api/shipping/partners/${partner_id}`, {
    method: 'PUT',
    token,
    body: payload
  });
};

// ==========================================
// SHIPMENTS (TRACKING)
// ==========================================
export const getShipments = async ({ token, searchParams = {} }: { token: string; searchParams?: any }) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/shipping/shipments${queryString}`, {
    method: 'GET',
    token
  });
};

export const createShipment = async ({ token, payload }: { token: string; payload: any }) => {
  return apiRequest('/api/shipping/shipments', {
    method: 'POST',
    token,
    body: payload
  });
};

export const updateShipmentStatus = async ({ token, shipment_id, payload }: { token: string; shipment_id: string; payload: any }) => {
  return apiRequest(`/api/shipping/shipments/${shipment_id}/status`, {
    method: 'PATCH',
    token,
    body: payload
  });
};

// ==========================================
// RETURN MANAGEMENT
// ==========================================
export const getReturns = async ({ token, searchParams = {} }: { token: string; searchParams?: any }) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/shipping/returns${queryString}`, {
    method: 'GET',
    token
  });
};

export const createReturnRequest = async ({ token, payload }: { token: string; payload: any }) => {
  return apiRequest('/api/shipping/returns', {
    method: 'POST',
    token,
    body: payload
  });
};

export const updateReturnStatus = async ({ token, return_id, payload }: { token: string; return_id: string; payload: any }) => {
  return apiRequest(`/api/shipping/returns/${return_id}/status`, {
    method: 'PATCH',
    token,
    body: payload
  });
};
