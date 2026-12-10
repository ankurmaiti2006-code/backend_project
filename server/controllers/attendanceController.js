const Attendance = require('../models/Attendance');
const User = require('../models/User');

// Helper to compute working hours
const calcHours = (inTime, outTime) => {
  if (!inTime || !outTime) return 0;
  const diff = (new Date(outTime) - new Date(inTime)) / (1000 * 60 * 60);
  return diff > 0 ? Number(diff.toFixed(2)) : 0;
};

// POST /api/attendance/check-in
const checkIn = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const existing = await Attendance.findOne({ employeeId: req.user.id, date: today });
    if (existing) return res.status(400).json({ message: 'Already checked in today' });

    const record = await Attendance.create({
      employeeId: req.user.id,
      date: today,
      checkIn: new Date(),
      status: 'Present',
    });

    res.status(201).json({ message: 'Checked in successfully', record });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/attendance/check-out
const checkOut = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const record = await Attendance.findOne({ employeeId: req.user.id, date: today });
    if (!record) return res.status(400).json({ message: 'Please check in first' });
    if (record.checkOut) return res.status(400).json({ message: 'Already checked out today' });

    record.checkOut = new Date();
    const hours = calcHours(record.checkIn, record.checkOut);
    record.status = hours < 4 ? 'Half-day' : 'Present';
    await record.save();

    res.status(200).json({ message: 'Checked out successfully', record });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/attendance (Supports date, month, status filters)
const getAttendance = async (req, res) => {
  try {
    const { date, month, status } = req.query;
    const query = req.user.role === 'admin' ? {} : { employeeId: req.user.id };

    if (date) query.date = date;
    else if (month) query.date = { $regex: `^${month}` };
    if (status && status !== 'all') query.status = status;

    const records = await Attendance.find(query)
      .populate('employeeId', 'name email department role')
      .sort({ date: -1, createdAt: -1 });

    const enriched = records.map((r) => ({
      ...r.toObject(),
      workingHours: calcHours(r.checkIn, r.checkOut),
    }));

    res.status(200).json({ count: enriched.length, records: enriched });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/attendance/:id (Admin edits attendance record)
const updateAttendance = async (req, res) => {
  try {
    const { status, checkIn: newIn, checkOut: newOut } = req.body;
    const record = await Attendance.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Record not found' });

    if (newIn) record.checkIn = new Date(newIn);
    if (newOut) record.checkOut = new Date(newOut);
    if (status) record.status = status;

    await record.save();
    res.status(200).json({ message: 'Attendance updated', record });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/attendance/:id (Admin deletes attendance record)
const deleteAttendance = async (req, res) => {
  try {
    const deleted = await Attendance.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Record not found' });
    res.status(200).json({ message: 'Attendance deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/attendance/stats/dashboard (Admin & Employee stats for Recharts)
const getDashboardStats = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const currentMonth = today.slice(0, 7);

    if (req.user.role === 'employee') {
      const [todayRec, monthRecs] = await Promise.all([
        Attendance.findOne({ employeeId: req.user.id, date: today }),
        Attendance.find({ employeeId: req.user.id, date: { $regex: `^${currentMonth}` } }).sort({ date: 1 }),
      ]);

      let present = 0;
      let halfDay = 0;
      let absent = 0;
      let totalHours = 0;

      monthRecs.forEach((r) => {
        if (r.status === 'Present') present++;
        else if (r.status === 'Half-day') halfDay++;
        else if (r.status === 'Absent') absent++;
        totalHours += calcHours(r.checkIn, r.checkOut);
      });

      return res.status(200).json({
        role: 'employee',
        todayDate: today,
        todayAttendance: todayRec
          ? { ...todayRec.toObject(), workingHours: calcHours(todayRec.checkIn, todayRec.checkOut) }
          : null,
        stats: { present, halfDay, absent, totalHours: Number(totalHours.toFixed(2)) },
        chartData: monthRecs.map((r) => ({
          date: r.date.slice(5),
          hours: calcHours(r.checkIn, r.checkOut),
        })),
      });
    }

    // Admin Dashboard Stats
    const [employees, todayRecs, monthRecs, recentActivity] = await Promise.all([
      User.find({ role: 'employee', isActive: true }),
      Attendance.find({ date: today }).populate('employeeId', 'name department role'),
      Attendance.find({ date: { $regex: `^${currentMonth}` } }),
      Attendance.find().populate('employeeId', 'name email department').sort({ updatedAt: -1 }).limit(6),
    ]);

    const presentToday = todayRecs.filter((r) => r.status === 'Present').length;
    const halfDayToday = todayRecs.filter((r) => r.status === 'Half-day').length;
    const absentToday = Math.max(0, employees.length - presentToday - halfDayToday);

    // Department-wise grouping
    const deptMap = {};
    employees.forEach((emp) => {
      if (!deptMap[emp.department]) deptMap[emp.department] = { department: emp.department, Present: 0, Absent: 0 };
    });
    todayRecs.forEach((rec) => {
      const dept = rec.employeeId?.department;
      if (dept && deptMap[dept] && (rec.status === 'Present' || rec.status === 'Half-day')) {
        deptMap[dept].Present += 1;
      }
    });
    Object.keys(deptMap).forEach((d) => {
      const totalInDept = employees.filter((e) => e.department === d).length;
      deptMap[d].Absent = Math.max(0, totalInDept - deptMap[d].Present);
    });

    // Daily monthly trend
    const dailyMap = {};
    monthRecs.forEach((r) => {
      if (!dailyMap[r.date]) dailyMap[r.date] = { date: r.date.slice(5), Present: 0, HalfDay: 0 };
      if (r.status === 'Present') dailyMap[r.date].Present += 1;
      if (r.status === 'Half-day') dailyMap[r.date].HalfDay += 1;
    });

    res.status(200).json({
      role: 'admin',
      todayDate: today,
      stats: {
        totalEmployees: employees.length,
        presentToday,
        halfDayToday,
        absentToday,
      },
      charts: {
        monthlyOverview: Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date)),
        presentVsAbsent: [
          { name: 'Present', value: presentToday },
          { name: 'Half-day', value: halfDayToday },
          { name: 'Absent', value: absentToday },
        ],
        departmentWise: Object.values(deptMap),
      },
      recentActivity,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  checkIn,
  checkOut,
  getAttendance,
  updateAttendance,
  deleteAttendance,
  getDashboardStats,
};