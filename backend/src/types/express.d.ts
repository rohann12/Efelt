export {};

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        phone: string;
        isAdmin: boolean;
      };
    }
  }
}
