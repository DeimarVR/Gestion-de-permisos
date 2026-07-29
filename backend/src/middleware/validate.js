// Middleware genérico de validación con Zod.
// Valida body / params / query y reemplaza con los datos ya saneados.
export const validate = (schema) => (req, _res, next) => {
  try {
    const parsed = schema.parse({
      body: req.body,
      params: req.params,
      query: req.query,
    })
    if (parsed.body) req.body = parsed.body
    if (parsed.params) req.params = parsed.params
    if (parsed.query) req.validatedQuery = parsed.query
    next()
  } catch (err) {
    next(err)
  }
}
