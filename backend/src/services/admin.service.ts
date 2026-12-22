import crypto from "crypto";
import Admin from "../models/admin.model";
import AdminSession from "../models/admin.session.model";
import { AppError } from "../middleware/error.middleware";

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD!;

export const ensureAdmin = async () => {
  const existing = await Admin.findOne().lean();
  if (!existing) {
    await Admin.create({ password: ADMIN_PASSWORD, isActive: true });
  }
};

export const loginAdmin = async (password: string) => {
  await ensureAdmin();
  const admin = await Admin.findOne({ isActive: true }).select("_id").lean();
  if (!admin) {
    throw new Error("No active admin account");
  }

  const isValid = password === ADMIN_PASSWORD;
  if (!isValid) {
    throw new AppError("Invalid admin password", 401);
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await AdminSession.create({
    admin: admin._id,
    token,
    expiresAt,
  });

  return {
    admin: { id: admin._id },
    token,
  };
};

export const verifyAdminToken = async (token: string) => {
  const session = await AdminSession.findOne({
    token,
    expiresAt: { $gt: new Date() },
  })
    .populate("admin", "_id isActive")
    .lean();

  if (!session || !session.admin || !(session.admin as any).isActive) {
    return null;
  }

  return { adminId: (session.admin as any)._id };
};
