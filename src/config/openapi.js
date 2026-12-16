const idParameter = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', minimum: 1 },
};

const response = (description) => ({ description });

function operation(tag, summary, options = {}) {
  const successCode = options.successCode || '200';
  const responses = {
    [successCode]: response(options.successDescription || 'Operación completada.'),
  };

  if (options.validationError !== false) {
    responses['400'] = response('Los datos enviados no son válidos.');
  }
  if (options.auth !== false) {
    responses['401'] = response('Falta autenticación o el token no es válido.');
    responses['403'] = response('El usuario no tiene permisos para esta operación.');
  }
  if (options.notFound) {
    responses['404'] = response('No se encontró el recurso solicitado.');
  }
  if (options.conflict) {
    responses['409'] = response('La solicitud entra en conflicto con el estado actual del recurso.');
  }

  const result = {
    tags: [tag],
    summary,
    responses,
  };

  if (options.auth !== false) {
    result.security = [{ bearerAuth: [] }];
  }
  if (options.parameters) {
    result.parameters = options.parameters;
  }
  if (options.body) {
    result.requestBody = {
      required: true,
      content: {
        'application/json': {
          schema: { $ref: `#/components/schemas/${options.body}` },
        },
      },
    };
  }

  return result;
}

const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'CRM Inmobiliaria API',
    version: '1.0.0',
    description: 'API REST para la gestión inmobiliaria. Las rutas protegidas requieren un JWT Bearer.',
  },
  servers: [{ url: '/', description: 'Servidor actual' }],
  tags: [
    { name: 'Autenticación' },
    { name: 'Contactos' },
    { name: 'CRM' },
    { name: 'Tareas' },
    { name: 'Usuarios y permisos' },
  ],
  paths: {
    '/auth/registro': {
      post: operation('Autenticación', 'Registrar un usuario', {
        auth: false,
        successCode: '201',
        body: 'RegistroRequest',
      }),
    },
    '/auth/login': {
      post: operation('Autenticación', 'Iniciar sesión y obtener un JWT', {
        auth: false,
        body: 'LoginRequest',
      }),
    },
    '/contactos': {
      get: operation('Contactos', 'Listar contactos', {
        parameters: [
          {
            name: 'tipoPersona',
            in: 'query',
            schema: { type: 'string', enum: ['FISICA', 'JURIDICA'] },
          },
          {
            name: 'activo',
            in: 'query',
            schema: { type: 'boolean' },
          },
        ],
      }),
      post: operation('Contactos', 'Crear un contacto', {
        successCode: '201',
        body: 'ContactoRequest',
      }),
    },
    '/contactos/{id}': {
      get: operation('Contactos', 'Obtener un contacto', {
        parameters: [idParameter],
        notFound: true,
      }),
      patch: operation('Contactos', 'Actualizar un contacto', {
        parameters: [idParameter],
        body: 'ActualizarContactoRequest',
        notFound: true,
      }),
      delete: operation('Contactos', 'Dar de baja un contacto', {
        parameters: [idParameter],
        notFound: true,
      }),
    },
    '/contactos/{id}/interacciones': {
      get: operation('Contactos', 'Listar interacciones de un contacto', {
        parameters: [idParameter],
        notFound: true,
      }),
      post: operation('Contactos', 'Registrar una interacción', {
        parameters: [idParameter],
        successCode: '201',
        body: 'InteraccionRequest',
        notFound: true,
      }),
    },
    '/contactos/{id}/busquedas': {
      post: operation('Contactos', 'Registrar una búsqueda inmobiliaria', {
        parameters: [idParameter],
        successCode: '201',
        body: 'BusquedaRequest',
        notFound: true,
      }),
    },
    '/consultas': {
      get: operation('CRM', 'Listar consultas'),
      post: operation('CRM', 'Registrar una consulta', {
        successCode: '201',
        body: 'ConsultaRequest',
      }),
    },
    '/propiedades': {
      get: operation('CRM', 'Listar propiedades', {
        parameters: [
          {
            name: 'tipoPropiedad',
            in: 'query',
            schema: { type: 'string', enum: ['CASA', 'DEPARTAMENTO', 'TERRENO', 'LOCAL', 'OFICINA'] },
          },
          {
            name: 'estado',
            in: 'query',
            schema: { type: 'string', enum: ['DISPONIBLE', 'RESERVADA', 'VENDIDA', 'ALQUILADA', 'RETIRADA'] },
          },
          { name: 'localidad', in: 'query', schema: { type: 'string' } },
        ],
      }),
      post: operation('CRM', 'Registrar una propiedad', {
        successCode: '201',
        body: 'PropiedadRequest',
      }),
    },
    '/propiedades/{id}': {
      get: operation('CRM', 'Obtener una propiedad', {
        parameters: [idParameter],
        notFound: true,
      }),
      patch: operation('CRM', 'Actualizar una propiedad', {
        parameters: [idParameter],
        body: 'ActualizarPropiedadRequest',
        notFound: true,
      }),
    },
    '/propiedades/{id}/visitas': {
      get: operation('CRM', 'Listar visitas de una propiedad', {
        parameters: [idParameter],
        notFound: true,
      }),
    },
    '/visitas': {
      post: operation('CRM', 'Registrar una visita', {
        successCode: '201',
        body: 'VisitaRequest',
      }),
    },
    '/tareas': {
      get: operation('Tareas', 'Listar tareas', {
        parameters: [
          {
            name: 'estado',
            in: 'query',
            schema: { type: 'string', enum: ['PENDIENTE', 'COMPLETADA', 'CANCELADA'] },
          },
          {
            name: 'vencidas',
            in: 'query',
            description: 'Si es true, limita a tareas pendientes con vencimiento anterior a hoy.',
            schema: { type: 'boolean' },
          },
          {
            name: 'idUsuario',
            in: 'query',
            description: 'Solo Administrador y Corredor/Gerente pueden filtrar por responsable.',
            schema: { type: 'integer', minimum: 1 },
          },
          { name: 'idContacto', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'idOperacion', in: 'query', schema: { type: 'integer', minimum: 1 } },
        ],
      }),
      post: operation('Tareas', 'Crear una tarea de seguimiento', {
        successCode: '201',
        body: 'TareaRequest',
        notFound: true,
      }),
    },
    '/tareas/{id}': {
      get: operation('Tareas', 'Obtener una tarea', {
        parameters: [idParameter],
        notFound: true,
      }),
      patch: operation('Tareas', 'Actualizar una tarea pendiente', {
        parameters: [idParameter],
        body: 'ActualizarTareaRequest',
        notFound: true,
        conflict: true,
      }),
      delete: operation('Tareas', 'Cancelar una tarea (baja lógica)', {
        parameters: [idParameter],
        notFound: true,
        conflict: true,
      }),
    },
    '/tareas/{id}/completar': {
      patch: operation('Tareas', 'Completar una tarea', {
        parameters: [idParameter],
        notFound: true,
        conflict: true,
      }),
    },
    '/operaciones': {
      get: operation('CRM', 'Listar operaciones', {
        parameters: [
          {
            name: 'tipoOperacion',
            in: 'query',
            schema: { type: 'string', enum: ['VENTA', 'ALQUILER'] },
          },
          { name: 'idEtapa', in: 'query', schema: { type: 'integer', minimum: 1 } },
        ],
      }),
      post: operation('CRM', 'Abrir una operación', {
        successCode: '201',
        body: 'OperacionRequest',
      }),
    },
    '/operaciones/{id}': {
      get: operation('CRM', 'Obtener una operación', {
        parameters: [idParameter],
        notFound: true,
        conflict: true,
      }),
    },
    '/operaciones/{id}/etapa': {
      patch: operation('CRM', 'Cambiar la etapa de una operación', {
        parameters: [idParameter],
        body: 'CambiarEtapaRequest',
        notFound: true,
        conflict: true,
      }),
    },
    '/operaciones/{id}/ofertas': {
      post: operation('CRM', 'Registrar una oferta', {
        parameters: [idParameter],
        successCode: '201',
        body: 'OfertaRequest',
        notFound: true,
      }),
    },
    '/operaciones/{id}/contratos': {
      post: operation('CRM', 'Crear un contrato de alquiler', {
        parameters: [idParameter],
        successCode: '201',
        body: 'ContratoRequest',
        notFound: true,
      }),
    },
    '/contratos': {
      get: operation('CRM', 'Listar contratos', {
        parameters: [
          {
            name: 'estado',
            in: 'query',
            schema: { type: 'string', enum: ['VIGENTE', 'POR_VENCER', 'VENCIDO', 'RENOVADO', 'RESCINDIDO'] },
          },
          { name: 'vencimientoDesde', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'vencimientoHasta', in: 'query', schema: { type: 'string', format: 'date' } },
        ],
      }),
    },
    '/panel': {
      get: operation('CRM', 'Obtener resumen de métricas del panel'),
    },
    '/menu': {
      get: operation('CRM', 'Obtener el menú habilitado para el usuario'),
    },
    '/catalogos': {
      get: operation('CRM', 'Obtener catálogos de la aplicación'),
    },
    '/perfiles': {
      get: operation('Usuarios y permisos', 'Listar perfiles'),
    },
    '/perfiles/{id}/programas': {
      get: operation('Usuarios y permisos', 'Obtener programas y permisos de un perfil', {
        parameters: [idParameter],
        notFound: true,
      }),
      put: operation('Usuarios y permisos', 'Actualizar programas y permisos de un perfil', {
        parameters: [idParameter],
        body: 'ActualizarProgramasRequest',
        notFound: true,
      }),
    },
    '/usuarios': {
      get: operation('Usuarios y permisos', 'Listar usuarios para Administrador y Corredor/Gerente'),
    },
    '/usuarios/{id}/perfiles': {
      put: operation('Usuarios y permisos', 'Actualizar perfiles de un usuario', {
        parameters: [idParameter],
        body: 'ActualizarPerfilesRequest',
        notFound: true,
      }),
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      RegistroRequest: {
        type: 'object',
        required: ['nombreUsuario', 'mail', 'contrasena', 'apellido', 'nombres', 'dni', 'fechaNac', 'sexo'],
        properties: {
          nombreUsuario: { type: 'string', minLength: 3 },
          mail: { type: 'string', format: 'email' },
          contrasena: { type: 'string', minLength: 8 },
          apellido: { type: 'string', minLength: 1 },
          nombres: { type: 'string', minLength: 1 },
          dni: { type: 'integer', minimum: 1 },
          fechaNac: { type: 'string', format: 'date' },
          sexo: { type: 'string', enum: ['F', 'M', 'X'] },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['contrasena'],
        anyOf: [{ required: ['nombreUsuario'] }, { required: ['mail'] }],
        properties: {
          nombreUsuario: { type: 'string', minLength: 1 },
          mail: { type: 'string', format: 'email' },
          contrasena: { type: 'string', minLength: 8 },
        },
      },
      ContactoRequest: {
        type: 'object',
        required: ['tipoPersona'],
        description: 'Para FISICA se requieren apellido, nombres, dni, fechaNac y sexo. Para JURIDICA se requieren razonSocial, tipoSocietario, fechaConstitucion y al menos un representante.',
        properties: {
          tipoPersona: { type: 'string', enum: ['FISICA', 'JURIDICA'] },
          idUsuario: { type: 'integer', minimum: 1 },
          cuitCuil: { type: 'string' },
          telefono: { type: 'string' },
          mail: { type: 'string', format: 'email' },
          domicilio: { type: 'string' },
          localidad: { type: 'string' },
          observaciones: { type: 'string' },
          activo: { type: 'boolean' },
          roles: { type: 'array', items: { type: 'integer', minimum: 1 }, uniqueItems: true },
          apellido: { type: 'string' },
          nombres: { type: 'string' },
          dni: { type: 'integer', minimum: 1 },
          fechaNac: { type: 'string', format: 'date' },
          sexo: { type: 'string', enum: ['F', 'M', 'X'] },
          razonSocial: { type: 'string' },
          nombreFantasia: { type: 'string' },
          tipoSocietario: { type: 'string', enum: ['SA', 'SRL', 'SAS', 'COOPERATIVA'] },
          fechaConstitucion: { type: 'string', format: 'date' },
          representantes: {
            type: 'array',
            items: {
              type: 'object',
              required: ['dni', 'cargo', 'fechaDesde'],
              properties: {
                dni: { type: 'integer', minimum: 1 },
                cargo: { type: 'string', minLength: 1 },
                fechaDesde: { type: 'string', format: 'date' },
                fechaHasta: { type: 'string', format: 'date' },
                esPrincipal: { type: 'boolean' },
                documentacionRespaldo: { type: 'string' },
              },
            },
          },
        },
      },
      ActualizarContactoRequest: {
        type: 'object',
        minProperties: 1,
        properties: {
          cuitCuil: { type: 'string', nullable: true },
          telefono: { type: 'string', nullable: true },
          mail: { type: 'string', format: 'email', nullable: true },
          domicilio: { type: 'string', nullable: true },
          localidad: { type: 'string', nullable: true },
          observaciones: { type: 'string', nullable: true },
          roles: { type: 'array', items: { type: 'integer', minimum: 1 }, uniqueItems: true },
          apellido: { type: 'string', minLength: 1 },
          nombres: { type: 'string', minLength: 1 },
          dni: { type: 'integer', minimum: 1 },
          fechaNac: { type: 'string', format: 'date' },
          sexo: { type: 'string', enum: ['F', 'M', 'X'] },
          razonSocial: { type: 'string', minLength: 1 },
          nombreFantasia: { type: 'string', nullable: true },
          tipoSocietario: { type: 'string', enum: ['SA', 'SRL', 'SAS', 'COOPERATIVA'] },
          fechaConstitucion: { type: 'string', format: 'date' },
        },
      },
      InteraccionRequest: {
        type: 'object',
        required: ['tipoInteraccion', 'medio', 'resultado'],
        properties: {
          idOperacion: { type: 'integer', minimum: 1, nullable: true },
          tipoInteraccion: { type: 'string', enum: ['SEGUIMIENTO', 'ENTREVISTA_CAPTACION'] },
          fecha: { type: 'string', format: 'date-time' },
          medio: { type: 'string', enum: ['LLAMADA', 'WHATSAPP', 'MAIL', 'EN_PERSONA'] },
          resultado: { type: 'string', minLength: 1 },
          notas: { type: 'string', nullable: true },
          proximaAccion: { type: 'string', nullable: true },
          fechaProxContacto: { type: 'string', format: 'date', nullable: true },
        },
      },
      BusquedaRequest: {
        type: 'object',
        required: ['tipoOperacion', 'tipoPropiedad'],
        properties: {
          tipoOperacion: { type: 'string', enum: ['COMPRA', 'ALQUILER'] },
          tipoPropiedad: { type: 'string', enum: ['CASA', 'DEPARTAMENTO', 'TERRENO', 'LOCAL', 'OFICINA'] },
          presupuestoMax: { anyOf: [{ type: 'number', nullable: true }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$', nullable: true }] },
          moneda: { type: 'string', enum: ['USD', 'ARS'], nullable: true },
          zona: { type: 'string', nullable: true },
          ambientes: { type: 'integer', minimum: 1, nullable: true },
          dormitorios: { type: 'integer', minimum: 0, nullable: true },
          antiguedadMax: { type: 'integer', minimum: 0, nullable: true },
          requiereCredito: { type: 'boolean' },
          activa: { type: 'boolean' },
          caracteristicas: { type: 'array', items: { type: 'integer', minimum: 1 }, uniqueItems: true },
        },
      },
      ConsultaRequest: {
        type: 'object',
        required: ['idContacto', 'idCanal', 'mensaje', 'estado'],
        properties: {
          idContacto: { type: 'integer', minimum: 1 },
          idPropiedad: { type: 'integer', minimum: 1, nullable: true },
          idCanal: { type: 'integer', minimum: 1 },
          fecha: { type: 'string', format: 'date-time' },
          mensaje: { type: 'string', minLength: 1 },
          estado: { type: 'string', enum: ['PENDIENTE', 'EN_SEGUIMIENTO', 'CERRADA'] },
        },
      },
      Propietario: {
        type: 'object',
        required: ['idContacto', 'porcentaje'],
        properties: {
          idContacto: { type: 'integer', minimum: 1 },
          porcentaje: { oneOf: [{ type: 'number' }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$' }] },
        },
      },
      PropiedadRequest: {
        type: 'object',
        required: ['tipoPropiedad', 'direccion', 'estado', 'propietarios'],
        properties: {
          tipoPropiedad: { type: 'string', enum: ['CASA', 'DEPARTAMENTO', 'TERRENO', 'LOCAL', 'OFICINA'] },
          direccion: { type: 'string', minLength: 1 },
          localidad: { type: 'string', nullable: true },
          esPH: { type: 'boolean' },
          ambientes: { type: 'integer', minimum: 1, nullable: true },
          dormitorios: { type: 'integer', minimum: 0, nullable: true },
          antiguedadAnios: { type: 'integer', minimum: 0, nullable: true },
          superficie: { anyOf: [{ type: 'number', nullable: true }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$', nullable: true }] },
          aptoCredito: { type: 'string', enum: ['NO_ESPECIFICADO', 'APTO_CREDITO', 'NO_APTO_CREDITO'] },
          latitud: { anyOf: [{ type: 'number', nullable: true }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$', nullable: true }] },
          longitud: { anyOf: [{ type: 'number', nullable: true }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$', nullable: true }] },
          descripcion: { type: 'string', nullable: true },
          llaveEntregada: { type: 'boolean' },
          estado: { type: 'string', enum: ['DISPONIBLE', 'RESERVADA', 'VENDIDA', 'ALQUILADA', 'RETIRADA'] },
          fechaAlta: { type: 'string', format: 'date' },
          propietarios: { type: 'array', minItems: 1, items: { $ref: '#/components/schemas/Propietario' } },
          caracteristicas: { type: 'array', items: { type: 'integer', minimum: 1 }, uniqueItems: true },
        },
      },
      ActualizarPropiedadRequest: {
        type: 'object',
        minProperties: 1,
        properties: {
          tipoPropiedad: { type: 'string', enum: ['CASA', 'DEPARTAMENTO', 'TERRENO', 'LOCAL', 'OFICINA'] },
          direccion: { type: 'string', minLength: 1 },
          localidad: { type: 'string', nullable: true },
          esPH: { type: 'boolean' },
          ambientes: { type: 'integer', minimum: 1, nullable: true },
          dormitorios: { type: 'integer', minimum: 0, nullable: true },
          antiguedadAnios: { type: 'integer', minimum: 0, nullable: true },
          superficie: { anyOf: [{ type: 'number', nullable: true }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$', nullable: true }] },
          aptoCredito: { type: 'string', enum: ['NO_ESPECIFICADO', 'APTO_CREDITO', 'NO_APTO_CREDITO'] },
          latitud: { anyOf: [{ type: 'number', nullable: true }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$', nullable: true }] },
          longitud: { anyOf: [{ type: 'number', nullable: true }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$', nullable: true }] },
          descripcion: { type: 'string', nullable: true },
          llaveEntregada: { type: 'boolean' },
          estado: { type: 'string', enum: ['DISPONIBLE', 'RESERVADA', 'VENDIDA', 'ALQUILADA', 'RETIRADA'] },
          fechaAlta: { type: 'string', format: 'date' },
          propietarios: { type: 'array', minItems: 1, items: { $ref: '#/components/schemas/Propietario' } },
          caracteristicas: { type: 'array', items: { type: 'integer', minimum: 1 }, uniqueItems: true },
        },
      },
      VisitaRequest: {
        type: 'object',
        required: ['idContacto', 'idPropiedad'],
        properties: {
          idContacto: { type: 'integer', minimum: 1 },
          idPropiedad: { type: 'integer', minimum: 1 },
          fechaHora: { type: 'string', format: 'date-time' },
          resultado: { type: 'string', nullable: true },
        },
      },
      OperacionRequest: {
        type: 'object',
        required: ['idPropiedad', 'idEtapa', 'tipoOperacion'],
        properties: {
          idPropiedad: { type: 'integer', minimum: 1 },
          idEtapa: { type: 'integer', minimum: 1 },
          idMotivoBaja: { type: 'integer', minimum: 1, nullable: true },
          idCliente: { type: 'integer', minimum: 1, nullable: true },
          tipoOperacion: { type: 'string', enum: ['VENTA', 'ALQUILER'] },
          precioUSD: { anyOf: [{ type: 'number', nullable: true }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$', nullable: true }] },
          precioARS: { anyOf: [{ type: 'number', nullable: true }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$', nullable: true }] },
          montoCierre: { anyOf: [{ type: 'number', nullable: true }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$', nullable: true }] },
          monedaCierre: { type: 'string', enum: ['USD', 'ARS'], nullable: true },
          honorarios: { anyOf: [{ type: 'number', nullable: true }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$', nullable: true }] },
          valorSugerido: { anyOf: [{ type: 'number', nullable: true }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$', nullable: true }] },
          esExclusiva: { type: 'boolean', nullable: true },
          fechaFirmaAutorizacion: { type: 'string', format: 'date', nullable: true },
          fechaVencAutorizacion: { type: 'string', format: 'date', nullable: true },
          fechaCierre: { type: 'string', format: 'date', nullable: true },
        },
      },
      CambiarEtapaRequest: {
        type: 'object',
        required: ['idEtapa'],
        properties: {
          idEtapa: { type: 'integer', minimum: 1 },
          idMotivoBaja: { type: 'integer', minimum: 1 },
          fechaCierre: { type: 'string', format: 'date' },
        },
      },
      OfertaRequest: {
        type: 'object',
        required: ['idContacto', 'monto', 'moneda', 'fecha', 'estado'],
        properties: {
          idContacto: { type: 'integer', minimum: 1 },
          monto: { oneOf: [{ type: 'number' }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$' }] },
          moneda: { type: 'string', enum: ['USD', 'ARS'] },
          fecha: { type: 'string', format: 'date' },
          estado: { type: 'string', enum: ['PENDIENTE', 'ACEPTADA', 'RECHAZADA', 'CONTRAOFERTA'] },
        },
      },
      ContratoRequest: {
        type: 'object',
        required: ['fechaFirma', 'fechaInicio', 'fechaVencimiento', 'montoAlquiler', 'moneda', 'frecuenciaAjuste', 'indiceAjuste', 'depositoGarantia', 'diasAviso', 'estado'],
        properties: {
          fechaFirma: { type: 'string', format: 'date' },
          fechaInicio: { type: 'string', format: 'date' },
          fechaVencimiento: { type: 'string', format: 'date' },
          montoAlquiler: { oneOf: [{ type: 'number' }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$' }] },
          moneda: { type: 'string', enum: ['USD', 'ARS'] },
          frecuenciaAjuste: { type: 'string', enum: ['TRIMESTRAL', 'SEMESTRAL', 'ANUAL'] },
          indiceAjuste: { type: 'string', enum: ['IPC', 'ICL', 'PORCENTAJE_FIJO', 'MONTO_FIJO'] },
          depositoGarantia: { oneOf: [{ type: 'number' }, { type: 'string', pattern: '^-?\\d+(\\.\\d+)?$' }] },
          diasAviso: { type: 'integer', minimum: 0 },
          estado: { type: 'string', enum: ['VIGENTE', 'POR_VENCER', 'VENCIDO', 'RENOVADO', 'RESCINDIDO'] },
          fechaRescision: { type: 'string', format: 'date', nullable: true },
          garantes: { type: 'array', items: { type: 'integer', minimum: 1 }, uniqueItems: true },
        },
      },
      TareaRequest: {
        type: 'object',
        required: ['titulo', 'fechaVencimiento'],
        properties: {
          titulo: { type: 'string', minLength: 1, maxLength: 150 },
          descripcion: { type: 'string', nullable: true },
          fechaVencimiento: {
            type: 'string',
            format: 'date',
            description: 'Debe ser hoy o una fecha futura.',
          },
          idContacto: { type: 'integer', minimum: 1 },
          idOperacion: { type: 'integer', minimum: 1 },
          idUsuario: {
            type: 'integer',
            minimum: 1,
            description: 'Solo Administrador y Corredor/Gerente pueden asignar otro responsable.',
          },
        },
      },
      ActualizarTareaRequest: {
        type: 'object',
        minProperties: 1,
        properties: {
          titulo: { type: 'string', minLength: 1, maxLength: 150 },
          descripcion: { type: 'string', nullable: true },
          fechaVencimiento: {
            type: 'string',
            format: 'date',
            description: 'Debe ser hoy o una fecha futura.',
          },
        },
      },
      ActualizarPerfilesRequest: {
        type: 'object',
        required: ['perfiles'],
        properties: {
          perfiles: { type: 'array', minItems: 1, items: { type: 'integer', minimum: 1 }, uniqueItems: true },
        },
      },
      ActualizarProgramasRequest: {
        type: 'object',
        required: ['programas'],
        properties: {
          programas: {
            type: 'array',
            items: {
              type: 'object',
              required: ['idPrograma', 'puedeVer', 'puedeCrear', 'puedeEditar', 'puedeEliminar'],
              properties: {
                idPrograma: { type: 'integer', minimum: 1 },
                puedeVer: { type: 'boolean' },
                puedeCrear: { type: 'boolean' },
                puedeEditar: { type: 'boolean' },
                puedeEliminar: { type: 'boolean' },
              },
            },
          },
        },
      },
    },
  },
};

module.exports = openapi;
