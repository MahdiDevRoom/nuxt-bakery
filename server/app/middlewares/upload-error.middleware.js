import multer from 'multer';

export default (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'Image size must not exceed 5 MB.' });
    }

    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ message: 'Unexpected image field.' });
    }
  }

  if (err.message === 'Invalid image format.') {
    return res.status(400).json({ message: err.message });
  }

  next(err);
};