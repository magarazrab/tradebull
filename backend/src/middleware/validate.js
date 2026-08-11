export function validate(schema) {
  return (req, res, next) => {
    try {
      const result = schema.safeParse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      if (!result.success) {
        return res.status(400).json({
          error: 'Ошибка валидации',
          details: result.error.flatten(),
        });
      }
      req.validated = result.data;
      next();
    } catch (err) {
      next(err);
    }
  };
}
