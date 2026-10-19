export class ProfileController {
  constructor({ profileService }) {
    this.profileService = profileService;
  }

  getMyProfile = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const result = await this.profileService.getMyProfile({ user_id: req.auth.user_id, seller_id });
    return res.json(result);
  };

  updateMyProfile = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const result = await this.profileService.updateMyProfile({
      user_id: req.auth.user_id,
      seller_id,
      payload: req.body
    });
    return res.json(result);
  };

  getMyPaymentDetails = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const result = await this.profileService.getMyPaymentDetails({ user_id: req.auth.user_id, seller_id });
    return res.json(result);
  };

  updateMyPaymentDetails = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const result = await this.profileService.updateMyPaymentDetails({
      user_id: req.auth.user_id,
      seller_id,
      payload: req.body
    });
    return res.json(result);
  };

  clearMyPaymentDetails = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const result = await this.profileService.clearMyPaymentDetails({ user_id: req.auth.user_id, seller_id });
    return res.json(result);
  };
}
