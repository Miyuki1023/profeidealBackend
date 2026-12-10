import 'dotenv/config';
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
  {
    nombre: 'Dra. Lucía Fernández Prado',
    carrera: 'Inteligencia Artificial',
    nivel: 'Posgrado',
    universidades: ['PUCP', 'Universidad de Lima'],
    cursos: [
      'Procesamiento de Lenguaje Natural',
      'Deep Learning',
      'Visión Computacional',
    ],
    biografia:
      'Investigadora en IA responsable, modelos generativos y aprendizaje profundo aplicado.',
  },
  {
    nombre: 'Mg. Roberto Salazar Núñez',
    carrera: 'Ingeniería de Software',
    nivel: 'Pregrado',
    universidades: ['UPC', 'UTEC'],
    cursos: [
      'Patrones de Diseño',
      'Pruebas de Software',
      'Integración Continua',
    ],
    biografia:
      'Arquitecto de software especializado en sistemas escalables y prácticas DevOps.',
  },
  {
    nombre: 'Ing. Daniela Ramos Córdova',
    carrera: 'Desarrollo Web',
    nivel: 'Pregrado',
    universidades: ['UTEC', 'SENATI'],
    cursos: ['React Avanzado', 'Node.js', 'APIs REST'],
    biografia:
      'Desarrolladora full stack que enseña aplicaciones web modernas con enfoque práctico.',
  },
  {
    nombre: 'Dr. Martín Vega Arias',
    carrera: 'Ciencia de Datos',
    nivel: 'Posgrado',
    universidades: ['UNI', 'PUCP'],
    cursos: ['Series de Tiempo', 'Econometría', 'Big Data'],
    biografia:
      'Científico de datos especializado en predicción, series temporales y plataformas distribuidas.',
  },
  {
    nombre: 'Lic. Camila Ponce Herrera',
    carrera: 'Psicología',
    nivel: 'Pregrado',
    universidades: ['Universidad de Lima', 'PUCP'],
    cursos: [
      'Psicología Educativa',
      'Desarrollo Humano',
      'Metodología de Investigación',
    ],
    biografia:
      'Psicóloga educativa con experiencia en motivación académica y aprendizaje inclusivo.',
  },
  {
    nombre: 'Mg. Fernando Lazo Medina',
    carrera: 'Administración',
    nivel: 'Posgrado',
    universidades: ['ESAN', 'PUCP'],
    cursos: ['Dirección Estratégica', 'Finanzas Corporativas', 'Gestión Ágil'],
    biografia:
      'Consultor empresarial que integra estrategia, liderazgo y gestión financiera.',
  },
  {
    nombre: 'Ing. Gabriela Soto Valdés',
    carrera: 'Ingeniería Industrial',
    nivel: 'Pregrado',
    universidades: ['UNI', 'UP'],
    cursos: ['Investigación de Operaciones', 'Lean Manufacturing', 'Logística'],
    biografia:
      'Ingeniera industrial con experiencia en optimización de procesos y gestión de operaciones.',
  },
  {
    nombre: 'Dr. Nicolás Rivas Benavides',
    carrera: 'Física',
    nivel: 'Posgrado',
    universidades: ['UNI', 'PUCP'],
    cursos: [
      'Física Cuántica',
      'Electromagnetismo',
      'Laboratorio Experimental',
    ],
    biografia:
      'Físico investigador dedicado a vincular teoría, experimentación y resolución creativa.',
  },
  {
    nombre: 'Lic. Patricia Ibarra Flores',
    carrera: 'Comunicación',
    nivel: 'Pregrado',
    universidades: ['UPC', 'Universidad de Lima'],
    cursos: ['Comunicación Digital', 'Periodismo Multiplataforma', 'Oratoria'],
    biografia:
      'Periodista y comunicadora especializada en narrativas digitales y expresión profesional.',
  },
  {
    nombre: 'Mg. Samuel Chávez Duarte',
    carrera: 'Negocios Digitales',
    nivel: 'Posgrado',
    universidades: ['ESAN', 'UTEC'],
    cursos: ['E-commerce', 'Growth Marketing', 'Transformación Digital'],
    biografia:
      'Emprendedor digital con experiencia en crecimiento de productos y estrategia de mercado.',
  },
  {
    nombre: 'Dra. Isabel Navarro León',
    carrera: 'Biotecnología',
    nivel: 'Posgrado',
    universidades: ['UPCH', 'UNI'],
    cursos: ['Biología Molecular', 'Bioinformática', 'Cultivos Celulares'],
    biografia:
      'Investigadora en biotecnología aplicada y análisis computacional de datos biológicos.',
  },
  {
    nombre: 'Ing. Diego Contreras Paz',
    carrera: 'Cloud Computing',
    nivel: 'Pregrado',
    universidades: ['UTEC', 'UPC'],
    cursos: ['Arquitectura Cloud', 'Kubernetes', 'Infraestructura como Código'],
    biografia:
      'Ingeniero cloud enfocado en disponibilidad, observabilidad y automatización de infraestructura.',
  },
  {
    nombre: 'Lic. Ana María Guerra Rojas',
    carrera: 'Idiomas',
    nivel: 'Técnico',
    universidades: ['PUCP', 'British Council'],
    cursos: ['Inglés Académico', 'Inglés de Negocios', 'Preparación TOEFL'],
    biografia:
      'Docente de idiomas con metodologías comunicativas y preparación para certificaciones.',
  },
  {
    nombre: 'Mg. Luis Alcántara Paredes',
    carrera: 'Contabilidad',
    nivel: 'Pregrado',
    universidades: ['PUCP', 'USIL'],
    cursos: ['Contabilidad Financiera', 'Auditoría', 'Tributación'],
    biografia:
      'Contador público con experiencia en auditoría financiera y planificación tributaria.',
  },
  {
    nombre: 'Dra. Renata Campos Acuña',
    carrera: 'Derecho',
    nivel: 'Posgrado',
    universidades: ['PUCP', 'UPC'],
    cursos: ['Derecho Digital', 'Propiedad Intelectual', 'Protección de Datos'],
    biografia:
      'Abogada especializada en regulación tecnológica, privacidad y protección de datos.',
  },
  {
    nombre: 'Mg. Omar Bustamante Rey',
    carrera: 'Educación',
    nivel: 'Posgrado',
    universidades: ['PUCP', 'UPN'],
    cursos: [
      'Diseño Instruccional',
      'Evaluación por Competencias',
      'Educación Virtual',
    ],
    biografia:
      'Especialista en aprendizaje digital y diseño de experiencias educativas mediadas por tecnología.',
  },
  {
    nombre: 'Ing. Valentina Mejía Liendo',
    carrera: 'Robótica',
    nivel: 'Pregrado',
    universidades: ['UNI', 'UTEC'],
    cursos: ['Robótica Autónoma', 'Sistemas Embebidos', 'Visión Artificial'],
    biografia:
      'Ingeniera mecatrónica que desarrolla proyectos prácticos de automatización y robótica.',
  },
];

async function runSeed() {
  const prisma = new PrismaClient();
  try {
    let created = 0;
    for (const teacher of INITIAL_TEACHERS) {
      const existing = await prisma.docente.findFirst({
        where: { nombre: teacher.nombre },
      });
      if (!existing) {
        await prisma.docente.create({ data: teacher });
        created += 1;
      }
    }
    console.log(
      `Seed completado: ${created} docentes nuevos agregados; ${INITIAL_TEACHERS.length - created} ya existían.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

runSeed().catch((error: unknown) => {
  console.error('Error ejecutando el seed:', error);
  process.exitCode = 1;
});
