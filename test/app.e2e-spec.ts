jest.mock('@supabase/server/core', () => ({
  verifyCredentials: jest.fn(),
}));

import {
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'crypto';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { SupabaseAuthGuard } from '../src/auth/supabase-auth.guard';
import { PrismaService } from '../src/database/prisma.service';
import { SupabaseService } from '../src/supabase/supabase.service';
import { AppModule } from '../src/app.module';

interface AuthPayload {
  access_token: string;
  user: { id: string; email: string; password?: string };
}

interface DocentePayload {
  _id: string;
  enlaces: string[];
  ratingPromedio: number;
  totalReviews: number;
  etiquetas: { puntual: number; motivador: number; estricto: number };
}

interface StatsPayload {
  summary: {
    totalDocentes: number;
    totalReviews: number;
    totalUsers: number;
    averageRating: number;
  };
}

describe('Ideal Teacher API (PostgreSQL integration E2E)', () => {
  let app: INestApplication<App>;
  let prisma!: PrismaService;
  let tokenA = '';
  let userAId = '';
  let tokenB = '';
  let docenteId = '';
  let reviewId = '';
  const credentials = new Map<string, { id: string; password: string }>();

  const fakeSupabase = {
    adminClient: {
      auth: {
        admin: {
          deleteUser: jest.fn((id: string) => {
            for (const [email, account] of credentials) {
              if (account.id === id) credentials.delete(email);
            }
            return { error: null };
          }),
          updateUserById: jest.fn((id: string, input: { password: string }) => {
            for (const account of credentials.values()) {
              if (account.id === id) account.password = input.password;
            }
            return { error: null };
          }),
        },
      },
    },
    authClient: {
      auth: {
        signUp: jest.fn((input: { email: string; password: string }) => {
          if (credentials.has(input.email)) {
            return {
              data: { user: null, session: null },
              error: {
                code: 'user_already_exists',
                message: 'User already registered',
              },
            };
          }
          const user = { id: randomUUID(), email: input.email };
          credentials.set(input.email, {
            id: user.id,
            password: input.password,
          });
          return {
            data: {
              user,
              session: { access_token: `test-token:${user.id}` },
            },
            error: null,
          };
        }),
        signInWithPassword: jest.fn(
          (input: { email: string; password: string }) => {
            const account = credentials.get(input.email);
            if (!account || account.password !== input.password) {
              return {
                data: { user: null, session: null },
                error: { message: 'Invalid login credentials' },
              };
            }
            return {
              data: {
                user: { id: account.id, email: input.email },
                session: { access_token: `test-token:${account.id}` },
              },
              error: null,
            };
          },
        ),
      },
    },
  };

  beforeAll(async () => {
    const guard = {
      canActivate: async (context: {
        switchToHttp: () => {
          getRequest: () => { headers: Record<string, string>; user?: unknown };
        };
      }) => {
        const request = context.switchToHttp().getRequest();
        const token = request.headers.authorization?.replace(/^Bearer\s+/i, '');
        const userId = token?.startsWith('test-token:')
          ? token.slice('test-token:'.length)
          : null;
        if (!userId) throw new UnauthorizedException();
        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: { id: true, email: true, role: true },
        });
        if (!user) throw new UnauthorizedException();
        request.user = { userId: user.id, email: user.email, role: user.role };
        return true;
      },
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(SupabaseService)
      .useValue(fakeSupabase)
      .overrideGuard(SupabaseAuthGuard)
      .useValue(guard)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
    prisma = moduleFixture.get(PrismaService);

    await prisma.favorite.deleteMany();
    await prisma.review.deleteMany();
    await prisma.docente.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    if (app) {
      await prisma.favorite.deleteMany();
      await prisma.review.deleteMany();
      await prisma.docente.deleteMany();
      await prisma.user.deleteMany();
      await app.close();
    }
  });

  it('serves API and database readiness', async () => {
    await request(app.getHttpServer())
      .get('/api')
      .expect(200)
      .expect((res) => {
        expect(res.body).toMatchObject({
          name: 'Ideal Teacher API',
          status: 'running',
        });
      });

    await request(app.getHttpServer())
      .get('/api/health/ready')
      .expect(200)
      .expect((res) => {
        expect(res.body).toMatchObject({
          status: 'ok',
          database: 'connected',
        });
      });
  });

  it('registers, logs in, protects /auth/me, and rejects duplicate emails', async () => {
    const registerA = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        nombre: 'Camila Rojas',
        email: 'camila@example.com',
        password: 'password123',
        carrera: 'Ingeniería de Software',
        universidad: 'UTEC',
      })
      .expect(201);
    const bodyA = registerA.body as AuthPayload;
    expect(bodyA.access_token).toBeDefined();
    expect(bodyA.user.password).toBeUndefined();
    tokenA = bodyA.access_token;
    userAId = bodyA.user.id;

    await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        nombre: 'Camila Duplicada',
        email: 'camila@example.com',
        password: 'password123',
      })
      .expect(409);

    const registerB = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        nombre: 'Diego Vega',
        email: 'diego@example.com',
        password: 'password123',
      })
      .expect(201);
    tokenB = (registerB.body as AuthPayload).access_token;

    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    const login = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'camila@example.com', password: 'password123' })
      .expect(201);
    expect((login.body as AuthPayload).access_token).toBe(tokenA);

    const me = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect((me.body as { email: string }).email).toBe('camila@example.com');
  });

  it('creates, searches, and updates teachers while enforcing ownership', async () => {
    await request(app.getHttpServer())
      .post('/api/docentes')
      .send({ nombre: 'Sin Auth', carrera: 'Sistemas', nivel: 'Pregrado' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/docentes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        nombre: 'Perfil inválido',
        carrera: 'Sistemas',
        nivel: 'Pregrado',
        enlaces: ['javascript:alert(1)'],
      })
      .expect(400);

    const created = await request(app.getHttpServer())
      .post('/api/docentes')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        nombre: 'Dra. Elena Mendoza',
        carrera: 'Ingeniería de Software',
        nivel: 'Pregrado',
        universidades: ['UTEC'],
        cursos: ['Arquitectura de Software'],
        enlaces: ['https://www.linkedin.com/in/elena-mendoza'],
      })
      .expect(201);
    const docente = created.body as DocentePayload;
    docenteId = docente._id;
    expect(docente.ratingPromedio).toBe(0);
    expect(docente.enlaces).toEqual([
      'https://www.linkedin.com/in/elena-mendoza',
    ]);

    const list = await request(app.getHttpServer())
      .get('/api/docentes?q=Elena')
      .expect(200);
    const listBody = list.body as {
      total: number;
      items: DocentePayload[];
    };
    expect(listBody.total).toBe(1);
    expect(listBody.items[0]._id).toBe(docenteId);

    await request(app.getHttpServer())
      .patch(`/api/docentes/${docenteId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ nombre: 'Intento no autorizado' })
      .expect(403);

    const updated = await request(app.getHttpServer())
      .patch(`/api/docentes/${docenteId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ enlaces: ['https://example.edu/faculty/elena'] })
      .expect(200);
    expect((updated.body as DocentePayload).enlaces).toEqual([
      'https://example.edu/faculty/elena',
    ]);
  });

  it('creates reviews, recalculates teacher metrics, and returns real stats', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/reviews')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        docenteId,
        comentario: 'Excelente dominio técnico y clases muy claras.',
        rating: 5,
        curso: 'Arquitectura de Software',
        recomendado: true,
        etiquetas: { puntual: true, motivador: true, estricto: false },
      })
      .expect(201);
    reviewId = (created.body as { _id: string })._id;

    await request(app.getHttpServer())
      .post('/api/reviews')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        docenteId,
        comentario: 'Otra reseña duplicada de prueba.',
        rating: 4,
      })
      .expect(409);

    const teacher = await request(app.getHttpServer())
      .get(`/api/docentes/${docenteId}`)
      .expect(200);
    expect(teacher.body).toMatchObject({
      ratingPromedio: 5,
      totalReviews: 1,
      etiquetas: { puntual: 1, motivador: 1, estricto: 0 },
    });

    await request(app.getHttpServer())
      .patch(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ rating: 3, recomendado: false })
      .expect(200);

    const stats = await request(app.getHttpServer())
      .get('/api/docentes/stats')
      .expect(200);
    expect((stats.body as StatsPayload).summary).toMatchObject({
      totalDocentes: 1,
      totalReviews: 1,
      totalUsers: 2,
      averageRating: 3,
    });
  });

  it('toggles favorites, protects other profiles, and deletes related records', async () => {
    const toggled = await request(app.getHttpServer())
      .post('/api/favorites/toggle')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ docenteId })
      .expect(201);
    expect((toggled.body as { isFavorite: boolean }).isFavorite).toBe(true);

    const mine = await request(app.getHttpServer())
      .get('/api/favorites')
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(mine.body).toHaveLength(1);

    await request(app.getHttpServer())
      .get(`/api/favorites/${userAId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/docentes/${docenteId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(200);
    expect(await prisma.review.count({ where: { docenteId } })).toBe(0);
    expect(await prisma.favorite.count({ where: { docenteId } })).toBe(0);
  });
});
