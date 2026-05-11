export class ProfileController {
  constructor({ profileService }) {
    this.profileService = profileService;
  }

  getMyProfile = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.profileService.getMyProfile({ userId: req.auth.user_id, sellerId });
    return res.json(result);
  };

  updateMyProfile = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.profileService.updateMyProfile({
      userId: req.auth.user_id,
      sellerId,
      payload: req.body
    });
    return res.json(result);
  };

  getMyPaymentDetails = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.profileService.getMyPaymentDetails({ userId: req.auth.user_id, sellerId });
    return res.json(result);
  };

  updateMyPaymentDetails = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.profileService.updateMyPaymentDetails({
      userId: req.auth.user_id,
      sellerId,
      payload: req.body
    });
    return res.json(result);
  };

  clearMyPaymentDetails = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.profileService.clearMyPaymentDetails({ userId: req.auth.user_id, sellerId });
    return res.json(result);
  };
}
