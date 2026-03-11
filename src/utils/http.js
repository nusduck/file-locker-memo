function sendData(res, data, meta) {
  const payload = { data };
  if (meta) payload.meta = meta;
  return res.json(payload);
}

function sendError(res, status, code, message, details) {
  return res.status(status).json({
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
}

module.exports = {
  sendData,
  sendError,
};
