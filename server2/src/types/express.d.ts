declare namespace Express {
  export interface Request {
    auth?: {
      userId: string;
      buyerId: string;
      token: string;
    };
  }
}
