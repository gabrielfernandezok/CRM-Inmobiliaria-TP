const { getJwtSecret } = require('../src/config/jwtSecret');

describe('getJwtSecret', () => {
  const originalSecret = process.env.JWT_SECRET;

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  });

  test('rechaza un secreto faltante', () => {
    delete process.env.JWT_SECRET;

    expect(() => getJwtSecret()).toThrow(
      'JWT_SECRET debe estar definido y tener al menos 32 caracteres.'
    );
  });

  test('rechaza un secreto menor a 32 caracteres', () => {
    process.env.JWT_SECRET = 'corto';

    expect(() => getJwtSecret()).toThrow(
      'JWT_SECRET debe estar definido y tener al menos 32 caracteres.'
    );
  });

  test('acepta y devuelve el secreto configurado de al menos 32 caracteres', () => {
    const secret = 'a'.repeat(32);
    process.env.JWT_SECRET = secret;

    expect(getJwtSecret()).toBe(secret);
  });
});
