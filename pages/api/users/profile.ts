import mongoose from "mongoose";
import { NextApiResponse } from "next";
import User from "../models/User";
import { IUserDocument } from "../models/types";
import { AuthNextApiRequest, connectDB, withProtect } from "../utils/auth";

const MIN_PASSWORD_LENGTH = 6;

// @desc    Get or update user profile
// @route   GET/PUT /api/users/profile
// @access  Private
//
// PUT body (all fields optional):
//   username        - new username (must be unique)
//   newPassword     - new password (requires currentPassword)
//   currentPassword - current password, required when changing password
async function handler(req: AuthNextApiRequest, res: NextApiResponse) {
  // Connect to the database
  await connectDB();

  // Only allow GET and PUT methods for this endpoint
  if (req.method !== "GET" && req.method !== "PUT") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    if (!req.user) {
      return res.status(401).json({ message: "Not authorized" });
    }

    // GET - Return user profile
    if (req.method === "GET") {
      return res.json({
        _id: req.user._id,
        username: req.user.username,
      });
    }

    // PUT - Update user profile
    const user = (await User.findById(req.user._id).select(
      "+password"
    )) as IUserDocument | null;

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { username, currentPassword, newPassword } = req.body ?? {};

    // Username (must be non-empty and unique)
    if (username !== undefined) {
      if (typeof username !== "string" || !username.trim()) {
        return res.status(400).json({ message: "Username cannot be empty" });
      }
      const trimmed = username.trim();
      if (trimmed !== user.username) {
        const taken = await User.exists({
          username: trimmed,
          _id: { $ne: user._id },
        });
        if (taken) {
          return res
            .status(400)
            .json({ message: "That username is already taken" });
        }
        user.username = trimmed;
      }
    }

    // Password (requires the current password)
    if (newPassword !== undefined && newPassword !== "") {
      if (typeof newPassword !== "string") {
        return res.status(400).json({ message: "Invalid password" });
      }
      if (newPassword.length < MIN_PASSWORD_LENGTH) {
        return res.status(400).json({
          message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`,
        });
      }
      if (typeof currentPassword !== "string" || !currentPassword) {
        return res
          .status(400)
          .json({ message: "Please enter your current password" });
      }
      const isMatch = await user.matchPassword(currentPassword);
      if (!isMatch) {
        return res
          .status(400)
          .json({ message: "Current password is incorrect" });
      }
      user.password = newPassword; // hashed by the pre-save hook
    }

    const updatedUser = await user.save();

    return res.json({
      _id: updatedUser._id,
      username: updatedUser.username,
      token: req.headers.authorization?.split(" ")[1], // Return the same token
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      const first = Object.values(error.errors)[0];
      return res
        .status(400)
        .json({ message: first?.message || "Invalid profile data" });
    }
    // Duplicate key (race on unique username)
    if ((error as { code?: number })?.code === 11000) {
      return res
        .status(400)
        .json({ message: "That username is already taken" });
    }
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
}

export default withProtect(handler);
