const MIN_JWT_SECRET_LENGTH = 32;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (typeof secret !== 'string' || secret.trim().length < MIN_JWT_SECRET_LENGTH) {
    throw new Error('JWT_SECRET debe estar definido y tener al menos 32 caracteres.');
  }

  return secret;
}

module.exports = { getJwtSecret };
