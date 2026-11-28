import { sendWithETag } from '../../utils/apiHelpers.js';

export class ShippingController {
  constructor({ shippingService }) {
    this.shippingService = shippingService;
  }

  // ==========================================
  // SHIPPING SETTINGS
  // ==========================================
  getSettings = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const result = await this.shippingService.getSettings({ seller_id });
    return sendWithETag(req, res, result, { maxAge: 30 });
  };

  updateSettings = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const result = await this.shippingService.updateSettings({
      seller_id,
      payload: req.body
    });
    return res.json(result);
  };

  // ==========================================
  // DELIVERY PARTNERS
  // ==========================================
  getPartners = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const result = await this.shippingService.getPartners({ seller_id });
    return sendWithETag(req, res, result, { maxAge: 30 });
  };

  updatePartner = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const partner_id = req.params.partner_id;
    const result = await this.shippingService.updatePartner({
      seller_id,
      partner_id,
      payload: req.body
    });
    return res.json(result);
  };

  // ==========================================
  // SHIPMENTS (TRACKING)
  // ==========================================
  getShipments = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const order_id = req.query.order_id;
    const { search, status, page, limit } = req.query;
    const result = await this.shippingService.getShipments({
      seller_id,
      order_id,
      search,
      status,
      page,
      limit
    });
    return res.json(result);
  };

  createShipment = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const result = await this.shippingService.createShipment({
      seller_id,
      payload: req.body
    });
    return res.status(201).json(result);
  };

  updateShipmentStatus = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const shipment_id = req.params.shipment_id;
    const result = await this.shippingService.updateShipmentStatus({
      seller_id,
      shipment_id,
      payload: req.body
    });
    return res.json(result);
  };

  // ==========================================
  // RETURN MANAGEMENT
  // ==========================================
  getReturns = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const order_id = req.query.order_id;
    const { status, page, limit } = req.query;
    const result = await this.shippingService.getReturns({
      seller_id,
      order_id,
      status,
      page,
      limit
    });
    return res.json(result);
  };

  createReturnRequest = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const result = await this.shippingService.createReturnRequest({
      seller_id,
      payload: req.body
    });
    return res.status(201).json(result);
  };

  updateReturnStatus = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const return_id = req.params.return_id;
    const result = await this.shippingService.updateReturnStatus({
      seller_id,
      return_id,
      payload: req.body
    });
    return res.json(result);
  };
}
