const mockPrisma = {
  usuario: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    create: jest.fn(),
  },
  personaFisica: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  perfil: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  programa: {
    findMany: jest.fn(),
  },
  rol: {
    upsert: jest.fn(),
  },
  contacto: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  propiedad: {
    findFirst: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
  tarea: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  operacion: {
    findFirst: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
  },
  motivoBaja: {
    findUnique: jest.fn(),
  },
  etapaOperacion: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
  },
  visita: {
    findMany: jest.fn(),
  },
  contratoAlquiler: {
    findMany: jest.fn(),
  },
  contactoRol: {
    create: jest.fn(),
    findMany: jest.fn(),
  },
  perfilUsuario: {
    create: jest.fn(),
    createMany: jest.fn(),
  },
  perfilPrograma: {
    findMany: jest.fn(),
  },
  $transaction: jest.fn(),
};

jest.mock('../src/config/prisma', () => mockPrisma);

const bcrypt = require('bcryptjs');
const express = require('express');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const frontendOrigin = 'http://localhost:5173';
process.env.FRONTEND_URL = frontendOrigin;
const app = require('../src/app');
const authRoutes = require('../src/routes/authRoutes');
const { createLoginRateLimiter, RATE_LIMIT_MESSAGE } = require('../src/middlewares/loginRateLimiter');
const { errorHandler } = require('../src/middlewares/errorHandler');

const testPassword = 'ClaveSegura123';
const testSecret = 'test-secret-for-integration-tests';
const operationStages = [
  { id: 1, descripcion: 'Nueva', orden: 1, tipoOperacion: 'AMBAS' },
  { id: 2, descripcion: 'En gestión', orden: 2, tipoOperacion: 'AMBAS' },
  { id: 3, descripcion: 'En negociación', orden: 3, tipoOperacion: 'AMBAS' },
  { id: 4, descripcion: 'Cerrada', orden: 4, tipoOperacion: 'AMBAS' },
  { id: 5, descripcion: 'Caída', orden: 5, tipoOperacion: 'AMBAS' },
  { id: 6, descripcion: 'Alquiler especial', orden: 6, tipoOperacion: 'ALQUILER' },
];

function makeUser(id, nombreUsuario, perfil, contrasena) {
  return {
    id,
    nombreUsuario,
    mail: `${nombreUsuario}@example.com`,
    contrasena,
    estado: 'ACTIVO',
    perfiles: [{ idPerfil: id, perfil: { id, nombre: perfil } }],
  };
}

function makeContact(id, idUsuario) {
  return {
    id,
    idUsuario,
    tipoPersona: 'FISICA',
    cuitCuil: null,
    telefono: '1122334455',
    mail: `contacto${id}@example.com`,
    domicilio: 'Calle 123',
    localidad: 'Buenos Aires',
    fechaAlta: new Date('2026-01-01T00:00:00.000Z'),
    observaciones: null,
    activo: true,
    personaFisica: {
      id,
      apellido: 'Pérez',
      nombres: 'Ana',
      dni: 20000000 + id,
      fechaNac: new Date('1990-01-01T00:00:00.000Z'),
      sexo: 'F',
    },
    personaJuridica: null,
    roles: [],
    propiedades: [],
  };
}

function dateAfterDays(days) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function dateAfterLocalDays(days) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

describe('API REST - integración HTTP', () => {
  let agent;
  let otherAgent;
  let admin;
  let manager;

  beforeAll(async () => {
    process.env.JWT_SECRET = testSecret;
    const hashedPassword = await bcrypt.hash(testPassword, 4);
    agent = makeUser(1, 'agente1', 'Agente', hashedPassword);
    otherAgent = makeUser(2, 'agente2', 'Agente', hashedPassword);
    admin = makeUser(3, 'admin', 'Administrador', hashedPassword);
    manager = makeUser(4, 'gerente', 'Corredor/Gerente', hashedPassword);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma.$transaction.mockImplementation((callback) => callback(mockPrisma));
    mockPrisma.usuario.findUnique.mockImplementation(({ where }) => {
      return [agent, otherAgent, admin, manager].find((user) => user.id === where.id) || null;
    });
    mockPrisma.usuario.findMany.mockResolvedValue([]);
    mockPrisma.usuario.findFirst.mockResolvedValue(null);
    mockPrisma.personaFisica.findUnique.mockResolvedValue(null);
    mockPrisma.contacto.findMany.mockResolvedValue([]);
    mockPrisma.contacto.findUnique.mockResolvedValue(null);
    mockPrisma.contacto.findFirst.mockResolvedValue(null);
    mockPrisma.contactoRol.findMany.mockResolvedValue([]);
    mockPrisma.propiedad.findFirst.mockResolvedValue(null);
    mockPrisma.operacion.findFirst.mockResolvedValue(null);
    mockPrisma.operacion.findMany.mockResolvedValue([]);
    mockPrisma.etapaOperacion.findMany.mockResolvedValue([]);
    mockPrisma.motivoBaja.findUnique.mockResolvedValue(null);
    mockPrisma.visita.findMany.mockResolvedValue([]);
    mockPrisma.contratoAlquiler.findMany.mockResolvedValue([]);
    mockPrisma.tarea.findMany.mockResolvedValue([]);
    mockPrisma.tarea.findFirst.mockResolvedValue(null);
  });

  function tokenFor(user) {
    return jwt.sign({ sub: user.id }, testSecret, { expiresIn: '1h' });
  }

  function as(user) {
    return { Authorization: `Bearer ${tokenFor(user)}` };
  }

  function configureOperationStage(idEtapa, tipoOperacion = 'VENTA') {
    mockPrisma.operacion.findFirst.mockResolvedValue({
      id: 5,
      idUsuario: agent.id,
      idEtapa,
      tipoOperacion,
    });
    mockPrisma.etapaOperacion.findMany.mockResolvedValue(operationStages);
  }

  test('Swagger publica la especificación y la interfaz interactiva', async () => {
    const specification = await request(app).get('/api-docs.json').expect(200);
    expect(specification.body.openapi).toBe('3.0.3');
    expect(specification.body.paths['/auth/login'].post).toBeDefined();
    expect(specification.body.paths['/propiedades'].post.security).toEqual([{ bearerAuth: [] }]);
    expect(specification.body.paths['/tareas'].post.security).toEqual([{ bearerAuth: [] }]);
    expect(specification.body.paths['/tareas/{id}/completar'].patch.responses['409']).toBeDefined();
    expect(specification.body.paths['/operaciones/{id}/etapa'].patch.responses['409']).toBeDefined();
    expect(specification.body.paths['/operaciones/{id}'].get).toBeDefined();

    const documentation = await request(app).get('/api-docs/').expect(200);
    expect(documentation.text).toContain('Swagger UI');
  });

  test('Helmet agrega cabeceras de seguridad', async () => {
    const response = await request(app).get('/');

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(response.headers['content-security-policy']).toBeDefined();
  });

  function createLimitedAuthApp(max = 3) {
    const limitedApp = express();
    limitedApp.use(express.json());
    limitedApp.use(
      '/auth',
      authRoutes.createAuthRouter({
        loginRateLimiter: createLoginRateLimiter({ max, windowMs: 15 * 60 * 1000 }),
      })
    );
    limitedApp.use(errorHandler);
    return limitedApp;
  }

  test('el cuarto intento de login devuelve 429 y los tres anteriores conservan el 401', async () => {
    const limitedApp = createLimitedAuthApp(3);

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const response = await request(limitedApp).post('/auth/login').send({
        nombreUsuario: 'inexistente',
        contrasena: testPassword,
      });
      expect(response.status).toBe(401);
      expect(response.body.message).toBe('Credenciales inválidas');
    }

    const limitedResponse = await request(limitedApp).post('/auth/login').send({
      nombreUsuario: 'inexistente',
      contrasena: testPassword,
    });
    expect(limitedResponse.status).toBe(429);
    expect(limitedResponse.body).toEqual({ message: RATE_LIMIT_MESSAGE });
  });

  test('el límite de login no bloquea el registro', async () => {
    const limitedApp = createLimitedAuthApp(3);

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      await request(limitedApp).post('/auth/login').send({
        nombreUsuario: 'inexistente',
        contrasena: testPassword,
      });
    }

    const registrationResponse = await request(limitedApp)
      .post('/auth/registro')
      .send({});
    expect(registrationResponse.status).toBe(400);
    expect(registrationResponse.body.message).toBe('Datos inválidos');
    expect(registrationResponse.status).not.toBe(429);
  });

  test('CORS permite el origen configurado del frontend', async () => {
    const response = await request(app)
      .get('/contactos')
      .set('Origin', frontendOrigin);

    expect(response.headers['access-control-allow-origin']).toBe(frontendOrigin);
  });

  test('CORS no permite otros orígenes', async () => {
    const response = await request(app)
      .get('/contactos')
      .set('Origin', 'http://sitio-malicioso.com');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('GET /operaciones y GET /operaciones/:id incluyen las etapas permitidas', async () => {
    configureOperationStage(2);
    const operation = {
      id: 5,
      idUsuario: agent.id,
      idEtapa: 2,
      tipoOperacion: 'VENTA',
      etapa: operationStages[1],
    };
    mockPrisma.operacion.findMany.mockResolvedValue([operation]);

    const listResponse = await request(app).get('/operaciones').set(as(agent));
    expect(listResponse.status).toBe(200);
    expect(listResponse.body[0].etapasPermitidas).toEqual([
      { id: 1, descripcion: 'Nueva' },
      { id: 3, descripcion: 'En negociación' },
      { id: 5, descripcion: 'Caída' },
    ]);

    const detailResponse = await request(app).get('/operaciones/5').set(as(agent));
    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.etapasPermitidas).toEqual(listResponse.body[0].etapasPermitidas);
  });

  test('PATCH /operaciones/:id/etapa avanza a la etapa siguiente', async () => {
    configureOperationStage(1);
    mockPrisma.operacion.update.mockResolvedValue({ id: 5, idEtapa: 2 });

    const response = await request(app)
      .patch('/operaciones/5/etapa')
      .set(as(agent))
      .send({ idEtapa: 2 });

    expect(response.status).toBe(200);
    expect(mockPrisma.operacion.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ idEtapa: 2 }) })
    );
  });

  test('PATCH /operaciones/:id/etapa retrocede una etapa', async () => {
    configureOperationStage(3);
    mockPrisma.operacion.update.mockResolvedValue({ id: 5, idEtapa: 2 });

    const response = await request(app)
      .patch('/operaciones/5/etapa')
      .set(as(agent))
      .send({ idEtapa: 2 });

    expect(response.status).toBe(200);
    expect(mockPrisma.operacion.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ idEtapa: 2 }) })
    );
  });

  test('PATCH /operaciones/:id/etapa responde 409 con las etapas permitidas ante un salto', async () => {
    configureOperationStage(1);

    const response = await request(app)
      .patch('/operaciones/5/etapa')
      .set(as(agent))
      .send({ idEtapa: 3 });

    expect(response.status).toBe(409);
    expect(response.body.message).toContain('"Nueva"');
    expect(response.body.message).toContain('"En negociación"');
    expect(response.body.message).toContain('Nueva');
    expect(response.body.message).toContain('En gestión');
    expect(response.body.message).toContain('Caída');
    expect(mockPrisma.operacion.update).not.toHaveBeenCalled();
  });

  test('PATCH /operaciones/:id/etapa responde 409 cuando la operación está en su etapa final', async () => {
    configureOperationStage(4);

    const response = await request(app)
      .patch('/operaciones/5/etapa')
      .set(as(agent))
      .send({ idEtapa: 3 });

    expect(response.status).toBe(409);
    expect(response.body.message).toContain('"Cerrada"');
    expect(response.body.message).toContain('Etapas permitidas: ninguna');
    expect(mockPrisma.operacion.update).not.toHaveBeenCalled();
  });

  test('PATCH /operaciones/:id/etapa permite la caída desde una etapa abierta con motivo', async () => {
    configureOperationStage(2);
    mockPrisma.motivoBaja.findUnique.mockResolvedValue({ id: 9 });
    mockPrisma.operacion.update.mockResolvedValue({ id: 5, idEtapa: 5, idMotivoBaja: 9 });

    const response = await request(app)
      .patch('/operaciones/5/etapa')
      .set(as(agent))
      .send({ idEtapa: 5, idMotivoBaja: 9 });

    expect(response.status).toBe(200);
    expect(mockPrisma.operacion.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ idEtapa: 5, idMotivoBaja: 9 }),
      })
    );
  });

  test('PATCH /operaciones/:id/etapa responde 409 para una etapa de otro tipo', async () => {
    configureOperationStage(2, 'VENTA');

    const response = await request(app)
      .patch('/operaciones/5/etapa')
      .set(as(agent))
      .send({ idEtapa: 6 });

    expect(response.status).toBe(409);
    expect(response.body.message).toContain('"En gestión"');
    expect(response.body.message).toContain('"Alquiler especial"');
    expect(response.body.message).toContain('Etapas permitidas: Nueva, En negociación, Caída');
    expect(mockPrisma.operacion.update).not.toHaveBeenCalled();
  });

  test('PATCH /operaciones/:id/etapa devuelve 404 si un Agente intenta cambiar una operación ajena', async () => {
    mockPrisma.operacion.findFirst.mockResolvedValue(null);

    const response = await request(app)
      .patch('/operaciones/99/etapa')
      .set(as(agent))
      .send({ idEtapa: 2 });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Recurso no encontrado');
    expect(mockPrisma.operacion.update).not.toHaveBeenCalled();
  });

  test('CORS responde al preflight con métodos y headers permitidos', async () => {
    const response = await request(app)
      .options('/contactos')
      .set('Origin', frontendOrigin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization');

    expect([200, 204]).toContain(response.status);
    expect(response.headers['access-control-allow-origin']).toBe(frontendOrigin);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(response.headers['access-control-allow-methods'].split(/,\s*/)).toEqual(
      expect.arrayContaining(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'])
    );
    expect(response.headers['access-control-allow-headers'].toLowerCase().split(/,\s*/)).toEqual(
      expect.arrayContaining(['content-type', 'authorization'])
    );
  });

  test('POST /auth/registro crea la cuenta y no devuelve la contraseña', async () => {
    const createdContact = { id: 21, tipoPersona: 'FISICA', activo: true };
    const createdPerson = {
      id: 21,
      apellido: 'López',
      nombres: 'María',
      dni: 30123456,
      fechaNac: new Date('1994-04-03T00:00:00.000Z'),
      sexo: 'F',
    };
    const createdUser = makeUser(21, 'maria', 'Agente', 'hash');
    mockPrisma.perfil.findUnique.mockResolvedValue({ id: 1, nombre: 'Agente' });
    mockPrisma.rol.upsert.mockResolvedValue({ id: 1, descripcionRol: 'Empleado' });
    mockPrisma.contacto.create.mockResolvedValue(createdContact);
    mockPrisma.contactoRol.create.mockResolvedValue({});
    mockPrisma.personaFisica.create.mockResolvedValue(createdPerson);
    mockPrisma.usuario.create.mockResolvedValue(createdUser);
    mockPrisma.usuario.findUnique.mockResolvedValue({
      ...createdUser,
      perfiles: [{ perfil: { nombre: 'Agente' } }],
    });

    const response = await request(app).post('/auth/registro').send({
      nombreUsuario: 'maria',
      mail: 'MARIA@example.com',
      contrasena: testPassword,
      apellido: 'López',
      nombres: 'María',
      dni: 30123456,
      fechaNac: '1994-04-03',
      sexo: 'F',
    });

    expect(response.status).toBe(201);
    expect(response.body.nombreUsuario).toBe('maria');
    expect(response.body.perfiles).toContain('Agente');
    expect(response.body).not.toHaveProperty('contrasena');
    expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
  });

  test('POST /auth/login acepta credenciales válidas y devuelve un JWT', async () => {
    mockPrisma.usuario.findFirst.mockResolvedValue(agent);
    mockPrisma.usuario.update.mockResolvedValue(agent);

    const response = await request(app).post('/auth/login').send({
      nombreUsuario: 'agente1',
      contrasena: testPassword,
    });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user.nombreUsuario).toBe('agente1');
    expect(response.body.user).not.toHaveProperty('contrasena');
    expect(mockPrisma.usuario.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: agent.id } })
    );
  });

  test('POST /auth/login devuelve 401 para credenciales incorrectas', async () => {
    mockPrisma.usuario.findFirst.mockResolvedValue(null);

    const response = await request(app).post('/auth/login').send({
      nombreUsuario: 'no-existe',
      contrasena: testPassword,
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Credenciales inválidas');
  });

  test('POST /auth/login rechaza a un usuario INACTIVO con 403', async () => {
    mockPrisma.usuario.findFirst.mockResolvedValue({ ...agent, estado: 'INACTIVO' });

    const response = await request(app).post('/auth/login').send({
      nombreUsuario: 'agente1',
      contrasena: testPassword,
    });

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Usuario inactivo');
    expect(mockPrisma.usuario.update).not.toHaveBeenCalled();
  });

  test('GET /contactos devuelve 401 si falta el token', async () => {
    const response = await request(app).get('/contactos');

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Token no proporcionado');
    expect(mockPrisma.contacto.findMany).not.toHaveBeenCalled();
  });

  test('GET /perfiles/:id/programas devuelve el catálogo y permisos solo al administrador', async () => {
    mockPrisma.perfil.findUnique.mockResolvedValue({ id: 2, nombre: 'Agente' });
    mockPrisma.programa.findMany.mockResolvedValue([
      {
        id: 4,
        idMenu: 1,
        nombre: 'Contactos',
        ruta: '/contactos',
        orden: 1,
        menu: { id: 1, nombre: 'CRM', orden: 1 },
        perfiles: [],
      },
    ]);

    const response = await request(app).get('/perfiles/2/programas').set(as(admin));

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: 2,
      nombre: 'Agente',
      programas: [
        {
          idPrograma: 4,
          nombre: 'Contactos',
          puedeVer: false,
          puedeCrear: false,
          puedeEditar: false,
          puedeEliminar: false,
        },
      ],
    });

    const forbiddenResponse = await request(app)
      .get('/perfiles/2/programas')
      .set(as(agent));
    expect(forbiddenResponse.status).toBe(403);
  });

  test('GET /usuarios permite consultar al administrador y al Corredor/Gerente, pero no al agente', async () => {
    const adminResponse = await request(app).get('/usuarios').set(as(admin));
    const managerResponse = await request(app).get('/usuarios').set(as(manager));
    const agentResponse = await request(app).get('/usuarios').set(as(agent));

    expect(adminResponse.status).toBe(200);
    expect(managerResponse.status).toBe(200);
    expect(agentResponse.status).toBe(403);
    expect(mockPrisma.usuario.findMany).toHaveBeenCalledTimes(2);
  });

  test('POST /contactos devuelve 400 si faltan datos obligatorios', async () => {
    const response = await request(app)
      .post('/contactos')
      .set(as(agent))
      .send({ tipoPersona: 'FISICA', nombres: 'Sin apellido' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Datos inválidos');
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  test('los cuerpos inválidos de todos los endpoints de escritura se rechazan antes del controlador', async () => {
    const cases = [
      ['POST', '/auth/registro', {}, null],
      ['POST', '/auth/login', {}, null],
      ['POST', '/contactos', {}, agent],
      ['PATCH', '/contactos/5', {}, agent],
      ['POST', '/contactos/5/interacciones', {}, agent],
      ['POST', '/contactos/5/busquedas', {}, agent],
      ['POST', '/consultas', {}, agent],
      ['POST', '/propiedades', {}, agent],
      ['PATCH', '/propiedades/5', {}, agent],
      ['POST', '/visitas', {}, agent],
      ['POST', '/operaciones', {}, agent],
      ['PATCH', '/operaciones/5/etapa', {}, agent],
      ['POST', '/operaciones/5/ofertas', {}, agent],
      ['POST', '/operaciones/5/contratos', {}, agent],
      ['PUT', '/usuarios/5/perfiles', {}, admin],
      ['PUT', '/perfiles/1/programas', {}, admin],
    ];

    for (const [method, path, body, user] of cases) {
      const call = request(app)[method.toLowerCase()](path);
      if (user) call.set(as(user));
      const response = await call.send(body);
      expect({ method, path, status: response.status, message: response.body.message }).toEqual({
        method,
        path,
        status: 400,
        message: 'Datos inválidos',
      });
    }

    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    expect(mockPrisma.contacto.create).not.toHaveBeenCalled();
    expect(mockPrisma.usuario.create).not.toHaveBeenCalled();
  });

  test('las fechas inválidas de registro y contacto se rechazan con mensajes en español', async () => {
    const registerResponse = await request(app).post('/auth/registro').send({
      nombreUsuario: 'fecha-mal',
      mail: 'fecha@example.com',
      contrasena: testPassword,
      apellido: 'Prueba',
      nombres: 'Fecha',
      dni: 30123457,
      fechaNac: '2026-02-31',
      sexo: 'F',
    });
    expect(registerResponse.status).toBe(400);
    expect(registerResponse.body.errors.map((error) => error.message)).toContain('La fecha no es válida');
    expect(mockPrisma.usuario.findFirst).not.toHaveBeenCalled();

    const contactResponse = await request(app)
      .post('/contactos')
      .set(as(agent))
      .send({
        tipoPersona: 'FISICA',
        apellido: 'Prueba',
        nombres: 'Fecha',
        dni: 30123457,
        fechaNac: '2026-02-31',
        sexo: 'F',
      });
    expect(contactResponse.status).toBe(400);
    expect(contactResponse.body.errors.map((error) => error.message)).toContain('La fecha no es válida');
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  test('la fecha del representante y un PATCH vacío se rechazan en la validación del body', async () => {
    const legalContactResponse = await request(app)
      .post('/contactos')
      .set(as(agent))
      .send({
        tipoPersona: 'JURIDICA',
        razonSocial: 'Empresa de prueba',
        tipoSocietario: 'SA',
        fechaConstitucion: '2020-01-01',
        representantes: [{ dni: 20123456, cargo: 'Apoderado', fechaDesde: '2026-02-31' }],
      });
    expect(legalContactResponse.status).toBe(400);
    expect(legalContactResponse.body.errors.map((error) => error.message)).toContain(
      'La fecha no es válida'
    );

    const emptyPatchResponse = await request(app)
      .patch('/contactos/5')
      .set(as(agent))
      .send({});
    expect(emptyPatchResponse.status).toBe(400);
    expect(emptyPatchResponse.body.errors.map((error) => error.message)).toContain(
      'Debe enviar al menos un campo para modificar'
    );
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  test('GET /contactos lista los contactos propios del agente', async () => {
    mockPrisma.contacto.findMany.mockResolvedValue([makeContact(11, agent.id)]);

    const response = await request(app).get('/contactos?activo=true').set(as(agent));

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({ id: 11, nombre: 'Pérez Ana' });
    expect(mockPrisma.contacto.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ idUsuario: agent.id, activo: true }),
      })
    );
  });

  test('GET /contactos incluye empresas que representan las personas físicas', async () => {
    const contact = makeContact(11, agent.id);
    contact.personaFisica.representantes = [
      {
        fechaDesde: new Date(new Date().toISOString().slice(0, 10)),
        fechaHasta: null,
        personaJuridica: { razonSocial: 'Inmobiliaria del Sur S.A.' },
      },
    ];
    mockPrisma.contacto.findMany.mockResolvedValue([contact]);

    const response = await request(app)
      .get('/contactos?tipoPersona=FISICA&activo=true')
      .set(as(agent));

    expect(response.status).toBe(200);
    expect(response.body[0]).toMatchObject({
      tipoPersona: 'FISICA',
      nombre: 'Pérez Ana',
      empresasRepresentadas: ['Inmobiliaria del Sur S.A.'],
    });
  });

  test('GET /propiedades/:id/visitas devuelve el historial de una propiedad autorizada', async () => {
    mockPrisma.propiedad.findFirst.mockResolvedValue({ id: 20, idUsuario: agent.id });
    mockPrisma.visita.findMany.mockResolvedValue([
      {
        id: 4,
        idPropiedad: 20,
        fechaHora: new Date('2026-03-10T12:30:00.000Z'),
        resultado: 'Interesada en la propiedad',
      },
    ]);

    const response = await request(app)
      .get('/propiedades/20/visitas')
      .set(as(agent));

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({
      id: 4,
      idPropiedad: 20,
      resultado: 'Interesada en la propiedad',
    });

    mockPrisma.propiedad.findFirst.mockResolvedValue(null);
    const deniedResponse = await request(app)
      .get('/propiedades/21/visitas')
      .set(as(agent));
    expect(deniedResponse.status).toBe(404);
    expect(mockPrisma.visita.findMany).toHaveBeenCalledTimes(1);
  });

  test('un agente solo lista sus propiedades y recibe 404 al pedir una propiedad ajena', async () => {
    mockPrisma.propiedad.findMany.mockResolvedValue([
      { id: 20, idUsuario: agent.id, direccion: 'Calle 123' },
    ]);

    const listResponse = await request(app).get('/propiedades').set(as(agent));

    expect(listResponse.status).toBe(200);
    expect(listResponse.body).toMatchObject([{ id: 20, idUsuario: agent.id }]);
    expect(mockPrisma.propiedad.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ idUsuario: agent.id }),
      })
    );

    mockPrisma.propiedad.findFirst.mockResolvedValue(null);
    const detailResponse = await request(app).get('/propiedades/21').set(as(agent));

    expect(detailResponse.status).toBe(404);
    expect(detailResponse.body.message).toBe('Recurso no encontrado');
    expect(mockPrisma.propiedad.findUnique).not.toHaveBeenCalled();
  });

  test('GET /tareas devuelve 401 sin token', async () => {
    const response = await request(app).get('/tareas');

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Token no proporcionado');
    expect(mockPrisma.tarea.findMany).not.toHaveBeenCalled();
  });

  test('GET /panel devuelve métricas de operaciones abiertas, visitas y contratos del agente', async () => {
    const operationFixtures = [
      { idUsuario: agent.id, idEtapa: 1, fechaCierre: null, idMotivoBaja: null },
      { idUsuario: agent.id, idEtapa: 2, fechaCierre: new Date(), idMotivoBaja: null },
      { idUsuario: agent.id, idEtapa: 2, fechaCierre: null, idMotivoBaja: 4 },
      { idUsuario: otherAgent.id, idEtapa: 2, fechaCierre: null, idMotivoBaja: null },
    ];
    mockPrisma.operacion.findMany.mockImplementation(({ where }) =>
      operationFixtures
        .filter((operation) =>
          (where.idUsuario === undefined || operation.idUsuario === where.idUsuario)
          && (where.fechaCierre === undefined || operation.fechaCierre === null)
          && (where.idMotivoBaja === undefined || operation.idMotivoBaja === null)
        )
        .map(({ idEtapa }) => ({ idEtapa }))
    );
    mockPrisma.etapaOperacion.findMany.mockResolvedValue([
      { id: 1, descripcion: 'Nueva', orden: 1 },
      { id: 2, descripcion: 'En gestión', orden: 2 },
      { id: 3, descripcion: 'Cerrada', orden: 3 },
    ]);

    const visitDate = new Date();
    visitDate.setHours(12, 0, 0, 0);
    const previousWeekVisitDate = new Date(visitDate);
    previousWeekVisitDate.setDate(previousWeekVisitDate.getDate() - 7);
    const visitFixtures = [
      { id: 1, idUsuario: agent.id, fechaHora: visitDate },
      { id: 2, idUsuario: otherAgent.id, fechaHora: visitDate },
      { id: 3, idUsuario: agent.id, fechaHora: previousWeekVisitDate },
    ];
    mockPrisma.visita.findMany.mockImplementation(({ where }) =>
      visitFixtures.filter((visit) =>
        (where.idUsuario === undefined || visit.idUsuario === where.idUsuario)
        && visit.fechaHora >= where.fechaHora.gte
        && visit.fechaHora <= where.fechaHora.lte
      ).map(({ id }) => ({ id }))
    );

    const dueSoonDate = dateAfterLocalDays(2);
    const outsideNoticeDate = dateAfterLocalDays(6);
    const dueSoon = {
      id: 10,
      idOperacion: 20,
      idUsuario: agent.id,
      fechaVencimiento: new Date(`${dueSoonDate}T00:00:00.000Z`),
      diasAviso: 5,
      estado: 'VIGENTE',
      operacion: { id: 20, propiedad: { direccion: 'Calle 123' } },
    };
    const outsideNoticeWindow = {
      ...dueSoon,
      id: 11,
      idOperacion: 21,
      fechaVencimiento: new Date(`${outsideNoticeDate}T00:00:00.000Z`),
      diasAviso: 5,
      operacion: { id: 21, propiedad: { direccion: 'Calle 456' } },
    };
    const anotherAgentsContract = {
      ...dueSoon,
      id: 12,
      idOperacion: 22,
      idUsuario: otherAgent.id,
      operacion: { id: 22, propiedad: { direccion: 'Calle 789' } },
    };
    mockPrisma.contratoAlquiler.findMany.mockImplementation(({ where }) =>
      [dueSoon, outsideNoticeWindow, anotherAgentsContract].filter((contract) =>
        where.estado.in.includes(contract.estado)
        && contract.fechaVencimiento >= where.fechaVencimiento.gte
        && (
          where.operacion?.idUsuario === undefined
          || contract.idUsuario === where.operacion.idUsuario
        )
      )
    );

    const response = await request(app).get('/panel').set(as(agent));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      operacionesAbiertas: 1,
      oportunidadesPorEtapa: [
        { idEtapa: 1, etapa: 'Nueva', orden: 1, cantidad: 1 },
        { idEtapa: 2, etapa: 'En gestión', orden: 2, cantidad: 0 },
        { idEtapa: 3, etapa: 'Cerrada', orden: 3, cantidad: 0 },
      ],
      visitasSemana: 1,
      contratosPorVencer: {
        cantidad: 1,
        contratos: [{
          id: 10,
          idOperacion: 20,
          direccionPropiedad: 'Calle 123',
          fechaVencimiento: dueSoonDate,
          diasRestantes: 2,
        }],
      },
    });

    expect(mockPrisma.operacion.findMany).toHaveBeenCalledWith({
      where: { idUsuario: agent.id, fechaCierre: null, idMotivoBaja: null },
      select: { idEtapa: true },
    });
    expect(mockPrisma.contratoAlquiler.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          operacion: { idUsuario: agent.id },
          estado: { in: ['VIGENTE', 'POR_VENCER'] },
        }),
        orderBy: { fechaVencimiento: 'asc' },
      })
    );

    const visitWhere = mockPrisma.visita.findMany.mock.calls[0][0].where;
    expect(visitWhere.idUsuario).toBe(agent.id);
    expect(visitWhere.fechaHora.gte.getDay()).toBe(1);
    expect(visitWhere.fechaHora.gte.getHours()).toBe(0);
    expect(visitWhere.fechaHora.lte.getDay()).toBe(0);
    expect(visitWhere.fechaHora.lte.getHours()).toBe(23);
    expect(visitWhere.fechaHora.lte.getMinutes()).toBe(59);
    expect(visitWhere.fechaHora.lte.getSeconds()).toBe(59);
  });

  test('GET /panel permite al administrador ver todas las operaciones y visitas', async () => {
    const operations = [
      { idUsuario: agent.id, idEtapa: 1, fechaCierre: null, idMotivoBaja: null },
      { idUsuario: otherAgent.id, idEtapa: 2, fechaCierre: null, idMotivoBaja: null },
      { idUsuario: otherAgent.id, idEtapa: 3, fechaCierre: new Date(), idMotivoBaja: null },
    ];
    mockPrisma.operacion.findMany.mockImplementation(({ where }) =>
      operations
        .filter((operation) =>
          (where.idUsuario === undefined || operation.idUsuario === where.idUsuario)
          && (where.fechaCierre === undefined || operation.fechaCierre === null)
          && (where.idMotivoBaja === undefined || operation.idMotivoBaja === null)
        )
        .map(({ idEtapa }) => ({ idEtapa }))
    );
    mockPrisma.etapaOperacion.findMany.mockResolvedValue([
      { id: 1, descripcion: 'Nueva', orden: 1 },
      { id: 2, descripcion: 'En gestión', orden: 2 },
      { id: 3, descripcion: 'Cerrada', orden: 3 },
    ]);
    mockPrisma.visita.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);

    const response = await request(app).get('/panel').set(as(admin));

    expect(response.status).toBe(200);
    expect(response.body.operacionesAbiertas).toBe(2);
    expect(response.body.oportunidadesPorEtapa.map(({ cantidad }) => cantidad)).toEqual([1, 1, 0]);
    expect(response.body.visitasSemana).toBe(2);
    expect(mockPrisma.operacion.findMany).toHaveBeenCalledWith({
      where: { fechaCierre: null, idMotivoBaja: null },
      select: { idEtapa: true },
    });
    expect(mockPrisma.visita.findMany.mock.calls[0][0].where.idUsuario).toBeUndefined();
    expect(mockPrisma.contratoAlquiler.findMany.mock.calls[0][0].where.operacion).toBeUndefined();
  });

  test('GET /panel devuelve 401 sin token', async () => {
    const response = await request(app).get('/panel');

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Token no proporcionado');
    expect(mockPrisma.operacion.findMany).not.toHaveBeenCalled();
  });

  test('POST /tareas crea la tarea para el agente autenticado y agrega los datos relacionados', async () => {
    const fechaVencimiento = dateAfterDays(1);
    mockPrisma.contacto.findFirst.mockResolvedValue({ id: 11, idUsuario: agent.id });
    mockPrisma.operacion.findFirst.mockResolvedValue({ id: 30, idUsuario: agent.id });
    mockPrisma.tarea.create.mockResolvedValue({
      id: 41,
      idUsuario: agent.id,
      idContacto: 11,
      idOperacion: 30,
      titulo: 'Llamar al interesado',
      descripcion: 'Coordinar una visita',
      fechaVencimiento: new Date(`${fechaVencimiento}T00:00:00.000Z`),
      estado: 'PENDIENTE',
      fechaCompletada: null,
      fechaCreacion: new Date(),
      contacto: {
        tipoPersona: 'FISICA',
        personaFisica: { apellido: 'Pérez', nombres: 'Ana' },
        personaJuridica: null,
      },
      operacion: { propiedad: { direccion: 'Calle 123' } },
    });

    const response = await request(app)
      .post('/tareas')
      .set(as(agent))
      .send({
        titulo: '  Llamar al interesado  ',
        descripcion: 'Coordinar una visita',
        fechaVencimiento,
        idContacto: 11,
        idOperacion: 30,
      });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: 41,
      idUsuario: agent.id,
      titulo: 'Llamar al interesado',
      nombreContacto: 'Pérez Ana',
      direccionPropiedad: 'Calle 123',
    });
    expect(mockPrisma.tarea.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          idUsuario: agent.id,
          idContacto: 11,
          idOperacion: 30,
          titulo: 'Llamar al interesado',
          fechaVencimiento: new Date(`${fechaVencimiento}T00:00:00.000Z`),
        }),
      })
    );
  });

  test('POST /tareas rechaza un título vacío y una fecha de vencimiento pasada', async () => {
    const fechaPasada = dateAfterDays(-1);
    const baseBody = { titulo: 'Llamar', fechaVencimiento: dateAfterDays(1) };

    const emptyTitleResponse = await request(app)
      .post('/tareas')
      .set(as(agent))
      .send({ ...baseBody, titulo: '   ' });
    expect(emptyTitleResponse.status).toBe(400);
    expect(emptyTitleResponse.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: ['titulo'] })])
    );

    const pastDateResponse = await request(app)
      .post('/tareas')
      .set(as(agent))
      .send({ ...baseBody, fechaVencimiento: fechaPasada });
    expect(pastDateResponse.status).toBe(400);
    expect(pastDateResponse.body.errors.map((error) => error.message)).toContain(
      'La fecha de vencimiento no puede ser anterior a hoy'
    );

    const longTitleResponse = await request(app)
      .post('/tareas')
      .set(as(agent))
      .send({ ...baseBody, titulo: 'x'.repeat(151) });
    expect(longTitleResponse.status).toBe(400);
    expect(mockPrisma.tarea.create).not.toHaveBeenCalled();
  });

  test('un agente recibe 403 si intenta asignar una tarea a otro usuario', async () => {
    const response = await request(app)
      .post('/tareas')
      .set(as(agent))
      .send({
        titulo: 'Llamar',
        fechaVencimiento: dateAfterDays(1),
        idUsuario: otherAgent.id,
      });

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('No tiene permisos para asignar tareas a otros usuarios');
    expect(mockPrisma.tarea.create).not.toHaveBeenCalled();
  });

  test('un administrador o gerente puede asignar una tarea a otro usuario', async () => {
    const fechaVencimiento = dateAfterDays(1);
    mockPrisma.tarea.create.mockResolvedValueOnce({
      id: 42,
      idUsuario: otherAgent.id,
      titulo: 'Llamar',
      fechaVencimiento: new Date(`${fechaVencimiento}T00:00:00.000Z`),
      contacto: null,
      operacion: null,
    }).mockResolvedValueOnce({
      id: 43,
      idUsuario: otherAgent.id,
      titulo: 'Llamar',
      fechaVencimiento: new Date(`${fechaVencimiento}T00:00:00.000Z`),
      contacto: null,
      operacion: null,
    });

    const response = await request(app)
      .post('/tareas')
      .set(as(admin))
      .send({ titulo: 'Llamar', fechaVencimiento, idUsuario: otherAgent.id });

    expect(response.status).toBe(201);
    expect(response.body.idUsuario).toBe(otherAgent.id);
    expect(mockPrisma.tarea.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ idUsuario: otherAgent.id }),
      })
    );

    const managerResponse = await request(app)
      .post('/tareas')
      .set(as(manager))
      .send({ titulo: 'Llamar', fechaVencimiento, idUsuario: otherAgent.id });

    expect(managerResponse.status).toBe(201);
    expect(managerResponse.body.idUsuario).toBe(otherAgent.id);
    expect(mockPrisma.tarea.create).toHaveBeenCalledTimes(2);
  });

  test('un agente no puede crear tareas ligadas a contactos u operaciones ajenos', async () => {
    const body = { titulo: 'Llamar', fechaVencimiento: dateAfterDays(1) };

    const contactResponse = await request(app)
      .post('/tareas')
      .set(as(agent))
      .send({ ...body, idContacto: 99 });
    expect(contactResponse.status).toBe(404);

    const operationResponse = await request(app)
      .post('/tareas')
      .set(as(agent))
      .send({ ...body, idOperacion: 99 });
    expect(operationResponse.status).toBe(404);
    expect(mockPrisma.tarea.create).not.toHaveBeenCalled();
    expect(mockPrisma.contacto.findFirst).toHaveBeenCalledWith({
      where: { id: 99, idUsuario: agent.id },
    });
    expect(mockPrisma.operacion.findFirst).toHaveBeenCalledWith({
      where: { id: 99, idUsuario: agent.id },
    });
  });

  test('un agente recibe 404 al ver o cambiar el estado de una tarea ajena', async () => {
    const requests = [
      ['get', '/tareas/90'],
      ['patch', '/tareas/90', { titulo: 'Cambiar título' }],
      ['patch', '/tareas/90/completar'],
      ['delete', '/tareas/90'],
    ];

    for (const [method, path, body] of requests) {
      const call = request(app)[method](path).set(as(agent));
      if (body) call.send(body);
      const response = await call;
      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Recurso no encontrado');
    }

    expect(mockPrisma.tarea.update).not.toHaveBeenCalled();
    expect(mockPrisma.tarea.findFirst).toHaveBeenCalledTimes(4);
    expect(mockPrisma.tarea.findFirst).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ where: { id: 90, idUsuario: agent.id } })
    );
  });

  test('GET /tareas filtra vencidas para el agente y administradores y gerentes ven todas', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const cutoff = new Date(`${today}T00:00:00.000Z`);

    const overdueResponse = await request(app)
      .get(`/tareas?vencidas=true&idUsuario=${otherAgent.id}`)
      .set(as(agent));
    expect(overdueResponse.status).toBe(200);
    expect(mockPrisma.tarea.findMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: {
          idUsuario: agent.id,
          estado: 'PENDIENTE',
          fechaVencimiento: { lt: cutoff },
        },
        orderBy: { fechaVencimiento: 'asc' },
      })
    );

    mockPrisma.tarea.findMany.mockResolvedValueOnce([
      {
        id: 91,
        idUsuario: otherAgent.id,
        estado: 'COMPLETADA',
        fechaVencimiento: cutoff,
        contacto: {
          tipoPersona: 'JURIDICA',
          personaFisica: null,
          personaJuridica: { razonSocial: 'Inmobiliaria del Sur S.A.' },
        },
        operacion: { propiedad: { direccion: 'Calle 456' } },
      },
    ]);
    const adminResponse = await request(app).get('/tareas').set(as(admin));

    expect(adminResponse.status).toBe(200);
    expect(adminResponse.body).toMatchObject([
      {
        id: 91,
        nombreContacto: 'Inmobiliaria del Sur S.A.',
        direccionPropiedad: 'Calle 456',
      },
    ]);
    expect(mockPrisma.tarea.findMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: {},
        orderBy: { fechaVencimiento: 'asc' },
      })
    );

    await request(app).get('/tareas').set(as(manager)).expect(200);
    expect(mockPrisma.tarea.findMany).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        where: {},
        orderBy: { fechaVencimiento: 'asc' },
      })
    );
  });

  test('GET /tareas permite filtrar por usuario, estado, contacto y operación al administrador', async () => {
    await request(app)
      .get('/tareas?idUsuario=2&estado=COMPLETADA&idContacto=11&idOperacion=30')
      .set(as(admin))
      .expect(200);

    expect(mockPrisma.tarea.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          idUsuario: otherAgent.id,
          estado: 'COMPLETADA',
          idContacto: 11,
          idOperacion: 30,
        },
      })
    );
  });

  test('GET /tareas rechaza filtros inválidos con 400', async () => {
    const response = await request(app)
      .get('/tareas?estado=ARCHIVADA')
      .set(as(agent));

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Datos inválidos');
    expect(response.body.errors[0].message).toBe('El valor seleccionado no es válido');
    expect(mockPrisma.tarea.findMany).not.toHaveBeenCalled();
  });

  test('GET /tareas/:id devuelve el detalle de una tarea propia', async () => {
    const task = {
      id: 92,
      idUsuario: agent.id,
      estado: 'PENDIENTE',
      titulo: 'Llamar',
      contacto: null,
      operacion: null,
    };
    mockPrisma.tarea.findFirst.mockResolvedValue(task);

    const response = await request(app).get('/tareas/92').set(as(agent));

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: 92, nombreContacto: null, direccionPropiedad: null });
    expect(mockPrisma.tarea.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 92, idUsuario: agent.id } })
    );
  });

  test('PATCH /tareas/:id modifica una tarea pendiente y rechaza las completadas', async () => {
    const pendingTask = { id: 93, idUsuario: agent.id, estado: 'PENDIENTE', contacto: null, operacion: null };
    const completedTask = { ...pendingTask, estado: 'COMPLETADA' };
    mockPrisma.tarea.findFirst
      .mockResolvedValueOnce(pendingTask)
      .mockResolvedValueOnce(completedTask);
    const fechaVencimiento = dateAfterDays(2);
    mockPrisma.tarea.update.mockResolvedValue({
      ...pendingTask,
      titulo: 'Título actualizado',
    });

    const emptyPatchResponse = await request(app)
      .patch('/tareas/93')
      .set(as(agent))
      .send({});
    expect(emptyPatchResponse.status).toBe(400);

    const response = await request(app)
      .patch('/tareas/93')
      .set(as(agent))
      .send({ titulo: 'Título actualizado', descripcion: null, fechaVencimiento });

    expect(response.status).toBe(200);
    expect(response.body.titulo).toBe('Título actualizado');
    expect(mockPrisma.tarea.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 93 },
        data: {
          titulo: 'Título actualizado',
          descripcion: null,
          fechaVencimiento: new Date(`${fechaVencimiento}T00:00:00.000Z`),
        },
      })
    );

    const completedResponse = await request(app)
      .patch('/tareas/93')
      .set(as(agent))
      .send({ titulo: 'No modificar' });
    expect(completedResponse.status).toBe(409);
    expect(mockPrisma.tarea.update).toHaveBeenCalledTimes(1);
  });

  test('completar guarda fechaCompletada y no permite completar dos veces', async () => {
    const pendingTask = { id: 94, idUsuario: agent.id, estado: 'PENDIENTE', contacto: null, operacion: null };
    const completedTask = {
      ...pendingTask,
      estado: 'COMPLETADA',
      fechaCompletada: new Date(),
    };
    mockPrisma.tarea.findFirst
      .mockResolvedValueOnce(pendingTask)
      .mockResolvedValueOnce(completedTask)
      .mockResolvedValueOnce({ ...pendingTask, estado: 'CANCELADA' });
    mockPrisma.tarea.update.mockResolvedValue(completedTask);

    const firstResponse = await request(app)
      .patch('/tareas/94/completar')
      .set(as(agent));
    expect(firstResponse.status).toBe(200);
    expect(firstResponse.body.estado).toBe('COMPLETADA');
    expect(mockPrisma.tarea.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 94 },
        data: { estado: 'COMPLETADA', fechaCompletada: expect.any(Date) },
      })
    );

    const repeatedResponse = await request(app)
      .patch('/tareas/94/completar')
      .set(as(agent));
    expect(repeatedResponse.status).toBe(409);

    const cancelledResponse = await request(app)
      .patch('/tareas/94/completar')
      .set(as(agent));
    expect(cancelledResponse.status).toBe(409);
    expect(mockPrisma.tarea.update).toHaveBeenCalledTimes(1);
  });

  test('DELETE /tareas/:id cancela sin borrar y rechaza cancelar dos veces', async () => {
    const pendingTask = { id: 95, idUsuario: agent.id, estado: 'PENDIENTE', contacto: null, operacion: null };
    const cancelledTask = { ...pendingTask, estado: 'CANCELADA' };
    mockPrisma.tarea.findFirst
      .mockResolvedValueOnce(pendingTask)
      .mockResolvedValueOnce(cancelledTask);
    mockPrisma.tarea.update.mockResolvedValue(cancelledTask);

    const firstResponse = await request(app).delete('/tareas/95').set(as(agent));
    expect(firstResponse.status).toBe(200);
    expect(firstResponse.body.estado).toBe('CANCELADA');
    expect(mockPrisma.tarea.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 95 },
        data: { estado: 'CANCELADA' },
      })
    );

    const repeatedResponse = await request(app).delete('/tareas/95').set(as(agent));
    expect(repeatedResponse.status).toBe(409);
    expect(mockPrisma.tarea.update).toHaveBeenCalledTimes(1);
  });

  test('un administrador puede cancelar una tarea asignada a otro agente', async () => {
    const task = { id: 96, idUsuario: otherAgent.id, estado: 'PENDIENTE', contacto: null, operacion: null };
    mockPrisma.tarea.findFirst.mockResolvedValue(task);
    mockPrisma.tarea.update.mockResolvedValue({ ...task, estado: 'CANCELADA' });

    const response = await request(app).delete('/tareas/96').set(as(admin));

    expect(response.status).toBe(200);
    expect(mockPrisma.tarea.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 96 } })
    );
    expect(mockPrisma.tarea.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { estado: 'CANCELADA' } })
    );
  });

  test('POST /contactos crea un contacto con el agente autenticado como dueño', async () => {
    const createdContact = { id: 15, idUsuario: agent.id, tipoPersona: 'FISICA', activo: true };
    mockPrisma.contacto.create.mockResolvedValue(createdContact);
    mockPrisma.personaFisica.create.mockResolvedValue({
      id: 15,
      apellido: 'Gómez',
      nombres: 'Luis',
      dni: 25123456,
      fechaNac: new Date('1988-05-06T00:00:00.000Z'),
      sexo: 'M',
    });

    const response = await request(app)
      .post('/contactos')
      .set(as(agent))
      .send({
        tipoPersona: 'FISICA',
        apellido: 'Gómez',
        nombres: 'Luis',
        dni: 25123456,
        fechaNac: '1988-05-06',
        sexo: 'M',
      });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: 15,
      idUsuario: agent.id,
      nombre: 'Gómez Luis',
    });
    expect(mockPrisma.contacto.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ idUsuario: agent.id }),
      })
    );
  });

  test('POST /contactos devuelve 409 al repetir DNI o CUIT', async () => {
    mockPrisma.personaFisica.findUnique.mockResolvedValueOnce({ id: 8 });
    const duplicateDniResponse = await request(app)
      .post('/contactos')
      .set(as(agent))
      .send({
        tipoPersona: 'FISICA',
        apellido: 'Repetido',
        nombres: 'DNI',
        dni: 20000008,
        fechaNac: '1990-01-01',
        sexo: 'F',
      });

    expect(duplicateDniResponse.status).toBe(409);
    expect(duplicateDniResponse.body.message).toBe('El contacto ya está registrado');

    mockPrisma.personaFisica.findUnique.mockResolvedValueOnce(null);
    mockPrisma.contacto.findUnique.mockResolvedValueOnce({ id: 9, cuitCuil: '20-12345678-9' });
    const duplicateCuitResponse = await request(app)
      .post('/contactos')
      .set(as(agent))
      .send({
        tipoPersona: 'FISICA',
        apellido: 'Repetido',
        nombres: 'CUIT',
        dni: 30123458,
        fechaNac: '1990-01-01',
        sexo: 'F',
        cuitCuil: '20-12345678-9',
      });

    expect(duplicateCuitResponse.status).toBe(409);
    expect(duplicateCuitResponse.body.message).toBe('El contacto ya está registrado');
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
  });

  test('un Agente recibe 403 al eliminar contactos o asignar perfiles', async () => {
    const deleteResponse = await request(app)
      .delete('/contactos/5')
      .set(as(agent));
    expect(deleteResponse.status).toBe(403);
    expect(deleteResponse.body.message).toBe('No tiene permisos para esta acción');

    const assignResponse = await request(app)
      .put('/usuarios/5/perfiles')
      .set(as(agent))
      .send({ perfiles: [2] });
    expect(assignResponse.status).toBe(403);
    expect(assignResponse.body.message).toBe('No tiene permisos para esta acción');
    expect(mockPrisma.contacto.updateMany).not.toHaveBeenCalled();
    expect(mockPrisma.perfilUsuario?.createMany).not.toHaveBeenCalled();
  });

  test('GET /contactos/:id devuelve 404 si el contacto no existe', async () => {
    mockPrisma.contacto.findUnique.mockResolvedValue(null);

    const response = await request(app).get('/contactos/999').set(as(agent));

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Recurso no encontrado');
  });

  test('GET /contactos/:id no permite al agente ver el contacto de otro agente', async () => {
    mockPrisma.contacto.findUnique.mockResolvedValue(makeContact(12, otherAgent.id));

    const response = await request(app).get('/contactos/12').set(as(agent));

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Recurso no encontrado');
  });

  test('GET /contactos/:id incluye las empresas representadas por la persona física', async () => {
    const contact = makeContact(12, agent.id);
    contact.personaFisica.representantes = [
      {
        idPersonaFisica: 12,
        idPersonaJuridica: 30,
        cargo: 'Apoderada',
        fechaDesde: new Date('2024-01-01T00:00:00.000Z'),
        fechaHasta: null,
        esPrincipal: true,
        personaJuridica: {
          id: 30,
          razonSocial: 'Inmobiliaria del Sur S.A.',
        },
      },
    ];
    mockPrisma.contacto.findUnique.mockResolvedValue(contact);

    const response = await request(app).get('/contactos/12').set(as(agent));

    expect(response.status).toBe(200);
    expect(response.body.personaFisica.representantes[0]).toMatchObject({
      idPersonaJuridica: 30,
      cargo: 'Apoderada',
      personaJuridica: { razonSocial: 'Inmobiliaria del Sur S.A.' },
    });
    expect(mockPrisma.contacto.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          personaFisica: {
            include: {
              representantes: {
                include: { personaJuridica: true },
              },
            },
          },
        }),
      })
    );
  });

  test('PATCH /contactos/:id no permite al agente modificar el contacto de otro agente', async () => {
    mockPrisma.contacto.findUnique.mockResolvedValue(makeContact(12, otherAgent.id));

    const response = await request(app)
      .patch('/contactos/12')
      .set(as(agent))
      .send({ telefono: '1199998888' });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Recurso no encontrado');
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    expect(mockPrisma.contacto.update).not.toHaveBeenCalled();
    expect(mockPrisma.personaFisica.update).not.toHaveBeenCalled();
  });

  test('PATCH /contactos/:id actualiza un contacto propio', async () => {
    const ownContact = makeContact(13, agent.id);
    mockPrisma.contacto.findUnique
      .mockResolvedValueOnce(ownContact)
      .mockResolvedValueOnce({ ...ownContact, telefono: '1188776655' });

    const response = await request(app)
      .patch('/contactos/13')
      .set(as(agent))
      .send({ telefono: '1188776655' });

    expect(response.status).toBe(200);
    expect(response.body.telefono).toBe('1188776655');
    expect(mockPrisma.contacto.update).toHaveBeenCalledWith({
      where: { id: 13 },
      data: { telefono: '1188776655' },
    });
  });
});
