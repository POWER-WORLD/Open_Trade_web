export class AuthController {
  constructor({ authService }) {
    this.authService = authService;
  }

  registerSeller = async (req, res) => {
    const result = await this.authService.registerSeller(req.body);
    return res.status(result.statusCode).json(result.body);
  };

  loginSeller = async (req, res) => {
    const result = await this.authService.loginSeller(req.body);
    return res.json(result);
  };

  verifyRegistrationOtp = async (req, res) => {
    const result = await this.authService.verifyRegistrationOtp(req.body);
    return res.json(result);
  };

  resendOtp = async (req, res) => {
    const result = await this.authService.resendOtp(req.body);
    return res.json(result);
  };

  requestContactChangeOtp = async (req, res) => {
    const result = await this.authService.requestContactChangeOtp({
      userId: req.auth.user_id,
      type: req.body.type,
      newValue: req.body.newValue
    });

    return res.json(result);
  };

  verifyContactChangeOtp = async (req, res) => {
    const result = await this.authService.verifyContactChangeOtp({
      userId: req.auth.user_id,
      type: req.body.type,
      newValue: req.body.newValue,
      otp: req.body.otp
    });

    return res.json(result);
  };

  changePassword = async (req, res) => {
    const result = await this.authService.changePassword({
      userId: req.auth.user_id,
      previousPassword: req.body.previousPassword,
      newPassword: req.body.newPassword
    });

    return res.json(result);
  };

  requestForgotPasswordOtp = async (req, res) => {
    const result = await this.authService.requestForgotPasswordOtp({
      email: req.body.email
    });

    return res.json(result);
  };

  resetForgotPassword = async (req, res) => {
    const result = await this.authService.resetForgotPassword({
      email: req.body.email,
      otp: req.body.otp,
      newPassword: req.body.newPassword
    });

    return res.json(result);
  };
}
