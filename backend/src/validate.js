const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCredentials({ email, password } = {}) {
  const errors = [];
  if (typeof email !== 'string' || !EMAIL.test(email.trim())) errors.push('A valid email is required');
  if (typeof password !== 'string' || password.length < 8) errors.push('Password must be at least 8 characters');
  return errors;
}

// partial=true allows PATCH/PUT bodies with only some fields
function validateTask(body = {}, partial = false) {
  const errors = [];
  const { title, description, dueDate, isCompleted } = body;
  if (!partial || title !== undefined) {
    if (typeof title !== 'string' || !title.trim()) errors.push('Title is required');
    else if (title.trim().length > 120) errors.push('Title must be 120 characters or fewer');
  }
  if (description !== undefined && (typeof description !== 'string' || description.length > 1000))
    errors.push('Description must be a string of 1000 characters or fewer');
  if (dueDate !== undefined && dueDate !== null && dueDate !== '' &&
      !/^\d{4}-\d{2}-\d{2}$/.test(dueDate))
    errors.push('Due date must use YYYY-MM-DD format');
  if (isCompleted !== undefined && typeof isCompleted !== 'boolean')
    errors.push('isCompleted must be true or false');
  return errors;
}

module.exports = { validateCredentials, validateTask };
