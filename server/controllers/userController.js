const bcrypt = require('bcryptjs');
const User = require('../models/User');

// GET /api/users (Admin only - with search, department, status filters)
const getUsers = async (req, res) => {
  try {
    const { search, department, status } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (department && department !== 'all') query.department = department;
    if (status === 'active') query.isActive = true;
    if (status === 'inactive') query.isActive = false;

    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    res.status(200).json({ count: users.length, users });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/users (Admin creates employee)
const createUser = async (req, res) => {
  try {
    const { name, email, password, department, role } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      department,
      role: role || 'employee',
      isActive: true,
    });

    res.status(201).json({
      message: 'Employee created successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        department: user.department,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/users/:id (Admin updates employee)
const updateUser = async (req, res) => {
  try {
    const { name, email, department, role, isActive } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'Employee not found' });

    if (name) user.name = name;
    if (email) user.email = email;
    if (department) user.department = department;
    if (role) user.role = role;
    if (typeof isActive === 'boolean') user.isActive = isActive;

    await user.save();
    res.status(200).json({ message: 'Employee updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/users/:id (Admin deletes or deactivates employee without losing attendance history)
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'Employee not found' });

    if (req.query.permanent === 'true') {
      await User.findByIdAndDelete(req.params.id);
      return res.status(200).json({ message: 'Employee deleted. Attendance history preserved.' });
    }

    user.isActive = false;
    await user.save();
    res.status(200).json({ message: 'Employee deactivated. Attendance history preserved.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getUsers, createUser, updateUser, deleteUser };