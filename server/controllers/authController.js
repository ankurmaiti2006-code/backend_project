const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Helper to create JWT token
const createToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
};

// 1. Register Employee (Public - always assigns role: 'employee')
const registerEmployee = async (req, res) => {
  try {
    const { name, email, password, department } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const employee = await User.create({
      name,
      email,
      password: hashedPassword,
      department,
      role: 'employee',
    });

    res.status(201).json({
      message: 'Employee registered and saved in MongoDB',
      user: {
        id: employee._id,
        name: employee.name,
        email: employee.email,
        department: employee.department,
        role: employee.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 2. Register Admin (Requires adminSecretKey in body)
const registerAdmin = async (req, res) => {
  try {
    const { name, email, password, department, adminSecretKey } = req.body;

    if (adminSecretKey !== process.env.ADMIN_SECRET_KEY) {
      return res.status(403).json({ message: 'Invalid Admin Secret Key' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const admin = await User.create({
      name,
      email,
      password: hashedPassword,
      department: department || 'Management',
      role: 'admin',
    });

    res.status(201).json({
      message: 'Admin registered and saved in MongoDB',
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        department: admin.department,
        role: admin.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 3. Login as Employee ONLY
const loginEmployee = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // Block Admins from using Employee login
    if (user.role !== 'employee') {
      return res.status(403).json({
        message: 'This is an Admin account. Please use the Admin Login endpoint.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const token = createToken(user);

    res.status(200).json({
      message: 'Employee login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        department: user.department,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 4. Login as Admin ONLY
const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    // Block Employees from using Admin login
    if (user.role !== 'admin') {
      return res.status(403).json({
        message: 'Access denied. You do not have Admin privileges.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const token = createToken(user);

    res.status(200).json({
      message: 'Admin login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        department: user.department,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  registerEmployee,
  registerAdmin,
  loginEmployee,
  loginAdmin,
};