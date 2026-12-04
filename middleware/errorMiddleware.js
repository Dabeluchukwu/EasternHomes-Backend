export const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

export const errorHandler = (err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;

  // Multer-specific friendly messages
  let message = err.message;
  if (err.code === "LIMIT_FILE_SIZE") message = "File too large (max 5MB per image).";
  if (err.code === "LIMIT_FILE_COUNT") message = "Too many images (max 10 per property).";
  if (err.message === "Only image files are allowed") message = err.message;

  res.status(statusCode).json({
    message,
    stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
};