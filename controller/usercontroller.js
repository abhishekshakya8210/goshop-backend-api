import User from "../model/usermodel.js";
import { blacklistToken, generateToken } from "../utils/token.js";

const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        status: false,
        message: "please enter your valid name email and password",
      });
    }

    const exitemail = await User.findOne({ email });
    if (exitemail) {
      return res.status(409).json({
        status: false,
        message: "user email already exite",
      });
    }

    const createacount = await User.create({
      name,
      email,
      password,
      ...(role && { role }),
    });

    return res.status(201).json({
      status: true,
      message: "acount created ",
      data: {
        id: createacount._id,
        name: createacount.name,
        email: createacount.email,
        role: createacount.role,
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// login
const Login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: false,
        message: "please enter email and password",
      });
    }

    const user = await User.findOne({ email });
    if (!user || user.password !== password) {
      return res.status(401).json({
        status: false,
        message: "user not login",
      });
    }

    const token = generateToken({
      id: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    res.cookie("token", token, {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      status: true,
      message: "user login successfully",
      token,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// profile
const profile = async (req, res) => {
  try {
    return res.status(200).json({
      status: true,
      message: "user profile fetched successfully",
      data: req.user,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// logout
const logout = async (req, res) => {
  try {
    blacklistToken(req.token, req.tokenExp);
    res.clearCookie("token");

    return res.status(200).json({
      status: true,
      message: "user logout successfully",
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

export { register, Login, profile, logout };