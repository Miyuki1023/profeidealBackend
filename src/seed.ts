import { PrismaClient } from '@prisma/client';

const INITIAL_TEACHERS = [
  {
    nombre: 'Dra. Elena Mendoza Ríos',
    carrera: 'Ingeniería de Software',
    nivel: 'Pregrado',
    universidades: ['Universidad Nacional Mayor de San Marcos', 'UTEC'],
    cursos: [
      'Arquitectura de Software',
      'Ingeniería de Requisitos',
      'Calidad de Software',
    ],
    biografia:
      'Doctora en Ciencias de la Computación con 12 años de experiencia docente en sistemas distribuidos y arquitectura limpia.',
  },
  {
    nombre: 'Mg. Carlos Paredes Villavicencio',
    carrera: 'Ciencia de Datos',
    nivel: 'Posgrado',
    universidades: ['PUCP'],
    cursos: [
      'Machine Learning',
      'Estadística Aplicada',
      'Visualización de Datos',
    ],
    biografia:
      'Especialista en analítica avanzada e IA aplicada a educación y plataformas SaaS.',
  },
  {
    nombre: 'Ing. Sofía Torres Aguilar',
    carrera: 'Ingeniería de Sistemas',
    nivel: 'Pregrado',
    universidades: ['UNI', 'UPC'],
    cursos: ['Estructuras de Datos', 'Algoritmos', 'Bases de Datos NoSQL'],
    biografia:
      'Ingeniera enfocada en optimización algorítmica, diseño de APIs y mentoría técnica para estudiantes.',
  },
  {
    nombre: 'Dr. Javier Morales Quispe',
    carrera: 'Matemática Aplicada',
    nivel: 'Pregrado',
    universidades: ['UNI'],
    cursos: ['Cálculo Multivariable', 'Álgebra Lineal', 'Métodos Numéricos'],
    biografia:
      'Docente investigador orientado a resolver problemas complejos paso a paso con ejemplos prácticos.',
  },
  {
    nombre: 'Lic. Valeria Castro León',
    carrera: 'Diseño UX/UI',
    nivel: 'Técnico',
    universidades: ['Toulouse Lautrec', 'UPC'],
    cursos: [
      'Diseño de Interfaces',
      'Investigación con Usuarios',
      'Accesibilidad Web',
    ],
    biografia:
      'Diseñadora de producto digital centrada en accesibilidad WCAG, sistemas de diseño y usabilidad.',
  },
  {
    nombre: 'Mg. Andrés Huamán Silva',
    carrera: 'Ciberseguridad',
    nivel: 'Posgrado',
    universidades: ['UTEC', 'PUCP'],
    cursos: [
      'Seguridad en Aplicaciones Web',
      'DevSecOps',
      'Criptografía Aplicada',
    ],
    biografia:
      'Consultor de seguridad ofensiva y defensiva con foco en OWASP Top 10 y arquitectura cloud.',
  },
];

async function runSeed() {
  const prisma = new PrismaClient();
  try {
    const existingCount = await prisma.docente.count();
    if (existingCount > 0) {
      console.log(
        `La base de datos ya contiene ${existingCount} docentes. No se duplicaron registros.`,
      );
      return;
    }

    await prisma.docente.createMany({ data: INITIAL_TEACHERS });
    console.log(
      `Seed completado: ${INITIAL_TEACHERS.length} docentes insertados correctamente.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

runSeed().catch((error: unknown) => {
  console.error('Error ejecutando el seed:', error);
  process.exitCode = 1;
});
