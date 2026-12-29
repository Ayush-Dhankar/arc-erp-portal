const Notification = require('../models/Notification');
const User = require('../models/User');
const Parent = require('../models/Parent');
const Specialist = require('../models/Specialist');
const Student = require('../models/Student');

async function createNotification({
  recipientUser,
  recipientRole,
  student = null,
  type = 'general',
  title,
  message,
  link = '',
}) {
  if (!recipientUser) return null;
  try {
    return await Notification.create({
      recipientUser,
      recipientRole,
      student,
      type,
      title,
      message,
      link,
    });
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
}

async function notifyAdmins({ student = null, type = 'general', title, message, link = '' }) {
  try {
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    await Promise.all(
      admins.map((a) =>
        createNotification({
          recipientUser: a._id,
          recipientRole: 'admin',
          student,
          type,
          title,
          message,
          link,
        })
      )
    );
  } catch (err) {
    console.error('notifyAdmins error:', err.message);
  }
}

async function notifyStudentParents({ studentId, type = 'general', title, message, link = '' }) {
  try {
    const student = await Student.findById(studentId).select('parents');
    if (!student || !student.parents?.length) return;
    const parents = await Parent.find({
      _id: { $in: student.parents },
      status: 'Active',
    }).select('user');
    await Promise.all(
      parents
        .filter((p) => p.user)
        .map((p) =>
          createNotification({
            recipientUser: p.user,
            recipientRole: 'parent',
            student: studentId,
            type,
            title,
            message,
            link,
          })
        )
    );
  } catch (err) {
    console.error('notifyStudentParents error:', err.message);
  }
}

async function notifySpecialist({ specialistId, studentId = null, type = 'general', title, message, link = '' }) {
  try {
    if (!specialistId) return;
    const sp = await Specialist.findById(specialistId).select('user');
    if (!sp || !sp.user) return;
    await createNotification({
      recipientUser: sp.user,
      recipientRole: 'specialist',
      student: studentId,
      type,
      title,
      message,
      link,
    });
  } catch (err) {
    console.error('notifySpecialist error:', err.message);
  }
}

module.exports = {
  createNotification,
  notifyAdmins,
  notifyStudentParents,
  notifySpecialist,
};
