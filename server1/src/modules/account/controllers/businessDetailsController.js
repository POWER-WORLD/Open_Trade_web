export class BusinessDetailsController {
  constructor({ businessDetailsService }) {
    this.businessDetailsService = businessDetailsService;
  }

  getMyBusinessDetails = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const result = await this.businessDetailsService.getMyBusinessDetails({
      user_id: req.auth.user_id,
      seller_id
    });
    return res.json(result);
  };

  upsertMyBusinessDetails = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const result = await this.businessDetailsService.upsertMyBusinessDetails({
      user_id: req.auth.user_id,
      seller_id,
      payload: req.body
    });
    return res.json(result);
  };

  clearMyBusinessDetails = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const result = await this.businessDetailsService.clearMyBusinessDetails({
      user_id: req.auth.user_id,
      seller_id
    });
    return res.json(result);
  };
}
