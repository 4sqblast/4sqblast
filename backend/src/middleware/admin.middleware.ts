import { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";
import { verifyAdminToken } from "../services/admin.service";

interface AuthRequest extends Request {
  adminId?: Types.ObjectId;
}

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = String(req.headers.authorization || "");
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7)
      : authHeader;

    if (!token) {
      return res.status(401).json({ message: "Admin token is required" });
    }

    const session = await verifyAdminToken(token);
    if (!session) {
      return res.status(401).json({ message: "Invalid or expired admin token" });
    }

    req.adminId = session.adminId;
    return next();
  } catch (err) {
    return res.status(401).json({ message: "Admin authentication failed" });
  }
};
