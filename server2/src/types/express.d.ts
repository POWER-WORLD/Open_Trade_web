declare namespace Express {
  export interface Request {
    auth?: {
      buyer_id: string;
      user_id: string;
      token: string;
    };
  }
}
