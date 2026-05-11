export class BusinessDetailsController {
  constructor({ businessDetailsService }) {
    this.businessDetailsService = businessDetailsService;
  }

  getMyBusinessDetails = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.businessDetailsService.getMyBusinessDetails({
      userId: req.auth.user_id,
      sellerId
    });
    return res.json(result);
  };

  upsertMyBusinessDetails = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.businessDetailsService.upsertMyBusinessDetails({
      userId: req.auth.user_id,
      sellerId,
      payload: req.body
    });
    return res.json(result);
  };

  clearMyBusinessDetails = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.businessDetailsService.clearMyBusinessDetails({
      userId: req.auth.user_id,
      sellerId
    });
    return res.json(result);
  };
}
