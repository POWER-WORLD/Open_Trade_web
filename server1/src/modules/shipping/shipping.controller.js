export class ShippingController {
  constructor({ shippingService }) {
    this.shippingService = shippingService;
  }

  // ==========================================
  // SHIPPING SETTINGS
  // ==========================================
  getSettings = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.shippingService.getSettings({ sellerId });
    return res.json(result);
  };

  updateSettings = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.shippingService.updateSettings({
      sellerId,
      payload: req.body
    });
    return res.json(result);
  };

  // ==========================================
  // DELIVERY PARTNERS
  // ==========================================
  getPartners = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.shippingService.getPartners({ sellerId });
    return res.json(result);
  };

  updatePartner = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const { partnerId } = req.params;
    const result = await this.shippingService.updatePartner({
      sellerId,
      partnerId,
      payload: req.body
    });
    return res.json(result);
  };

  // ==========================================
  // SHIPMENTS (TRACKING)
  // ==========================================
  getShipments = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const { orderId, order_id, search, status } = req.query;
    const result = await this.shippingService.getShipments({
      sellerId,
      orderId: order_id || orderId,
      search,
      status
    });
    return res.json(result);
  };

  createShipment = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.shippingService.createShipment({
      sellerId,
      payload: req.body
    });
    return res.status(201).json(result);
  };

  updateShipmentStatus = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const { shipmentId } = req.params;
    const result = await this.shippingService.updateShipmentStatus({
      sellerId,
      shipmentId,
      payload: req.body
    });
    return res.json(result);
  };

  // ==========================================
  // RETURN MANAGEMENT
  // ==========================================
  getReturns = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const { orderId, order_id, status } = req.query;
    const result = await this.shippingService.getReturns({
      sellerId,
      orderId: order_id || orderId,
      status
    });
    return res.json(result);
  };

  createReturnRequest = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.shippingService.createReturnRequest({
      sellerId,
      payload: req.body
    });
    return res.status(201).json(result);
  };

  updateReturnStatus = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const { returnId } = req.params;
    const result = await this.shippingService.updateReturnStatus({
      sellerId,
      returnId,
      payload: req.body
    });
    return res.json(result);
  };
}
